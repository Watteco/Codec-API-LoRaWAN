const examples = require("./examples.json");
const { driver } = require("./main.js");

describe("Modbus Nois'O bundle examples", () => {
    test.each(examples)("$description", ({ type, input, output }) => {
        const result = type === "uplink"
            ? driver.decodeUplink({ ...input, bytes: Buffer.from(input.bytes, "hex") })
            : driver.encodeDownlink(input);

        expect(result).toStrictEqual(output);
    });
});
