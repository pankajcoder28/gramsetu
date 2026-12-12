
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const OTP_EXPIRY_MINUTES = 5;

const generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

const hashOTP = (otp) => {
    const secret = process.env.OTP_SECRET;

    if (!secret) {
        throw new Error("OTP_SECRET is not configured.");
    }

    return crypto
        .createHmac("sha256", secret)
        .update(otp)
        .digest("hex");
};

const getOTPExpiry = () => {
    return new Date(
        Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    );
};

const sendOTP = async (email, otp) => {
    const requiredVariables = [
        "EMAIL_HOST",
        "EMAIL_USER",
        "EMAIL_PASS",
        "EMAIL_FROM",
    ];

    for (const variable of requiredVariables) {
        if (!process.env[variable]) {
            throw new Error(
                `${variable} is not configured.`
            );
        }
    }

    const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: Number(process.env.EMAIL_PORT || 587),
        secure: process.env.EMAIL_SECURE === "true",

        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });

    await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to: email,
        subject: "GramSetu - Email Verification OTP",

        text: `
Your GramSetu verification OTP is: ${otp}

This OTP is valid for 5 minutes.

Do not share this OTP with anyone.
`,

        html: `
            <div style="font-family: Arial, sans-serif;
                        max-width: 500px;
                        margin: auto;
                        padding: 24px;">

                <h2>Welcome to GramSetu</h2>

                <p>
                    Use the following OTP to verify
                    your email address.
                </p>

                <h1 style="
                    letter-spacing: 8px;
                    color: #247A48;
                ">
                    ${otp}
                </h1>

                <p>This OTP expires in 5 minutes.</p>

                <p>
                    Do not share this OTP with anyone.
                </p>

                <p>GramSetu Team</p>
            </div>
        `,
    });

    return true;
};

module.exports = {
    generateOTP,
    hashOTP,
    getOTPExpiry,
    sendOTP,
};
