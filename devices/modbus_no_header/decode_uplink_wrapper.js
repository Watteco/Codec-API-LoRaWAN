driver.decodeUplinkInter = driver.decodeUplink;

driver.decodeUplink = function (input, optBatchParams, optEndpointCorresponder, optUnits) {
    var output = driver.decodeUplinkInter(input, optBatchParams, optEndpointCorresponder, optUnits);

    if (output.errors) {
        return output;
    }

    return driver.decodeModbusWithoutHeader(input, output);
};

(typeof globalThis !== "undefined" ? globalThis : this).decodeUplink = driver.decodeUplink;
