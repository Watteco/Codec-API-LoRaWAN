module.exports = {
    target: "node",
    mode: "production",
    entry: "./modbus_noiso.js",
    output: {
        filename: "main.js",
        path: ".",
        library: "driver"
    }
};
