
const ROLES = {
    USER: "user",
    ARTISAN: "artisan",
    SHG: "shg",
    WAREHOUSE_OWNER: "warehouse_owner",
    BUYER: "buyer",
    LOGISTICS_PARTNER: "logistics_partner",
    INSPECTOR: "inspector",
    ADMIN: "admin",
};

const PUBLIC_ROLES = Object.freeze([
    ROLES.USER,
    ROLES.ARTISAN,
    ROLES.SHG,
    ROLES.WAREHOUSE_OWNER,
    ROLES.BUYER,
    ROLES.LOGISTICS_PARTNER,
]);

const RESTRICTED_ROLES = Object.freeze([
    ROLES.INSPECTOR,
    ROLES.ADMIN,
]);

ROLES.PUBLIC_ROLES = PUBLIC_ROLES;
ROLES.RESTRICTED_ROLES = RESTRICTED_ROLES;

module.exports = Object.freeze(ROLES);
