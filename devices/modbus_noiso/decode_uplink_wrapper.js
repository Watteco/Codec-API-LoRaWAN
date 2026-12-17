driver.decodeUplinkInter = driver.decodeUplink;

driver.decodeUplink = function (input, optBatchParams, optEndpointCorresponder, optUnits) {
    var output = driver.decodeUplinkInter(input, optBatchParams, optEndpointCorresponder, optUnits);
    var data = output.data;
    var bytes = input && input.bytes;
    if (!data || !bytes || bytes[2] !== 0x80 || bytes[3] !== 0x07) {
        return output;
    }

    var options = driver.getRenkeUplinkOptions();
    var endpoint = ((bytes[0] & 0xE0) >> 5) | ((bytes[0] & 0x06) << 2);

    function readModbusField(name) {
        // Read attribute responses use the original names in the shared decoder.
        var aliases = bytes[1] === 0x01 ? undefined : options.endpointCorresponder[name];
        return data[aliases ? aliases[endpoint] : name];
    }

    var payload = readModbusField("modbus_payload");
    if (payload === undefined) {
        return output;
    }

    var slaveId = readModbusField("modbus_slaveID");
    if (readModbusField("modbus_fnctID") !== 3 || readModbusField("modbus_datasize") !== 2 ||
        typeof slaveId !== "number" || slaveId % 1 !== 0 || slaveId < 1 || slaveId > 254 ||
        !/^[0-9a-f]{4}$/i.test(payload)) {
        output.warnings = output.warnings.concat("Unrecognized Modbus noise response");
        return output;
    }

    // The RENKE response contains an unsigned big-endian register in tenths of a decibel.
    var noise = parseInt(payload, 16) / 10;
    var sample = { variable: "noise", value: noise, date: input.recvTime };
    if (options.noiseUnit) {
        sample.unit = options.noiseUnit;
        data.noise_unit = options.noiseUnit;
    }
    data.noise = noise;
    data.samples.push(sample);
    return output;
};

(typeof globalThis !== "undefined" ? globalThis : this).decodeUplink = driver.decodeUplink;
