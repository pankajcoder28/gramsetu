const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");

const isPhoneUniqueIndex = (index) =>
    index.unique &&
    Object.keys(index.key || {}).length === 1 &&
    index.key.phone === 1;

const isStringPhoneIndex = (index) =>
    isPhoneUniqueIndex(index) &&
    index.partialFilterExpression?.phone?.$type === "string";

const migrateUserPhoneIndex = async () => {
    const uri = process.env.MONGO_URI;
    if (!uri) {
        throw new Error("MONGO_URI is missing from backend/.env.");
    }

    await mongoose.connect(uri, {
        autoIndex: false,
        serverSelectionTimeoutMS: 10000,
    });

    try {
        const users = mongoose.connection.collection("users");
        const collectionExists = await mongoose.connection.db
            .listCollections({ name: "users" })
            .hasNext();
        let indexes = collectionExists ? await users.indexes() : [];
        let desiredIndex = indexes.find(isStringPhoneIndex);

        if (!desiredIndex) {
            try {
                const name = await users.createIndex(
                    { phone: 1 },
                    {
                        unique: true,
                        name: "phone_unique_string",
                        partialFilterExpression: {
                            phone: { $type: "string" },
                        },
                    }
                );
                desiredIndex = { name };
            } catch (error) {
                if (![85, 86].includes(error.code)) {
                    throw error;
                }

                indexes = await users.indexes();
                for (const index of indexes.filter(isPhoneUniqueIndex)) {
                    await users.dropIndex(index.name);
                }

                const name = await users.createIndex(
                    { phone: 1 },
                    {
                        unique: true,
                        name: "phone_unique_string",
                        partialFilterExpression: {
                            phone: { $type: "string" },
                        },
                    }
                );
                desiredIndex = { name };
            }
        }

        indexes = await users.indexes();
        for (const index of indexes.filter(isPhoneUniqueIndex)) {
            if (index.name !== desiredIndex.name) {
                await users.dropIndex(index.name);
            }
        }

        console.log("User phone index migration completed.");
    } finally {
        await mongoose.disconnect();
    }
};

migrateUserPhoneIndex().catch((error) => {
    console.error("User phone index migration failed:", error.message);
    process.exitCode = 1;
});
