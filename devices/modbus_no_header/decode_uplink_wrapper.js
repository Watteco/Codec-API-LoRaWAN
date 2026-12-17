driver.decodeUplinkInter = driver.decodeUplink;

driver.decodeUplink = function (input) {
    var output = driver.decodeUplinkInter.apply(driver, arguments);

    if (output.errors) {
        return output;
    }

    return driver.decodeModbusWithoutHeader(input, output);
};

(typeof globalThis !== "undefined" ? globalThis : this).decodeUplink = driver.decodeUplink;
