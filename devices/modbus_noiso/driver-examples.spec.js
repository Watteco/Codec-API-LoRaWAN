const fs = require("node:fs");
const path = require("node:path");
const examples = require("./examples.json");

// Apply the same wrapper that the build appends to main.js.
const wrapper = fs.readFileSync(path.join(__dirname, "decode_uplink_wrapper.js"), "utf8");
const applyWrapper = new Function("driver", "globalThis", wrapper);

function createDriver() {
    const driver = { ...require("./modbus_noiso") };
    applyWrapper(driver, {});
    return driver;
}

describe("Modbus Nois'O examples", () => {
    const driver = createDriver();

    test.each(examples)("$description", ({ type, input, output }) => {
        const result = type === "uplink"
            ? driver.decodeUplink({ ...input, bytes: Buffer.from(input.bytes, "hex") })
            : driver.encodeDownlink(input);

        expect(result).toStrictEqual(output);
    });

    test("forwards and retains optional batch, endpoint and unit parameters", () => {
        jest.isolateModules(() => {
            const driver = createDriver();
            const batchParams = [3, [
                { taglbl: 0, resol: 10, sampletype: 7, lblname: "temperature", divide: 100 },
                { taglbl: 5, resol: 100, sampletype: 6, lblname: "battery_voltage", divide: 1000 }
            ]];
            const endpoints = {
                modbus_payload: ["modbus_payload_EP1", "modbus_payload_EP2"],
                modbus_fnctID: ["modbus_fnctID_EP1", "modbus_fnctID_EP2"]
            };
            const unitOverrides = { noise: "custom-noise-unit", temperature: "Cel" };
            const noiseInput = { ...examples[0].input, bytes: "31" + examples[0].input.bytes.slice(2) };
            const decoded = driver.decodeUplink({ ...noiseInput }, batchParams, endpoints, unitOverrides);

            expect(decoded.data).toMatchObject({
                modbus_payload_EP2: "028F",
                modbus_fnctID_EP2: 3,
                noise: 65.5,
                noise_unit: "custom-noise-unit"
            });
            expect(decoded.data.samples).toContainEqual({
                variable: "noise", value: 65.5, date: noiseInput.recvTime, unit: "custom-noise-unit"
            });
            expect(driver.decodeUplink({ ...noiseInput })).toStrictEqual(decoded);

            const batch = driver.decodeUplink({
                bytes: "20010000017d0585a8e9401708f07703fcd903",
                fPort: 125,
                recvTime: "2023-07-19T07:51:25.508Z"
            });
            expect(batch).toMatchObject({ data: { batch_counter: 1, temperature: 25.9, temperature_unit: "Cel" } });
        });
    });
});
