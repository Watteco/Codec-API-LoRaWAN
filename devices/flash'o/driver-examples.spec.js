let examples = require("./examples.json");
let driver = require("./flash'o.js");
/*..............
Test suites
..............*/
describe("Decode uplink", () => {
    examples.forEach((example) => {
        if (example.type === "uplink") {
            it(example.description, () => {
                // Given
                const input = {
                    bytes: Buffer.from(example.input.bytes, "hex"),
                    fPort: example.input.fPort,
                };

                if (example.input.recvTime !== undefined) {
                    input.recvTime = example.input.recvTime;
                }

                // When
                const result = driver.decodeUplink(input);

                // Then
                const expected = example.output;
                expect(result).toStrictEqual(expected);
            });
        }
    });
});

describe("Analog Input reports", () => {
    function decodeAnalogInput(valueHex) {
        return driver.decodeUplink({
            bytes: Buffer.from("310a000c005539" + valueHex, "hex"),
            fPort: 125,
            recvTime: "2026-09-28T15:00:00Z",
        });
    }

    it.each([
        ["4201e577", 32.47408676147461],
        ["00000000", 0],
    ])("decodes the complete value %s", (valueHex, expected) => {
        expect(decodeAnalogInput(valueHex).data.analog).toBe(expected);
    });

    it.each(["", "42", "4201", "4201e5"])("rejects an incomplete value (%j)", (valueHex) => {
        expect(decodeAnalogInput(valueHex)).toStrictEqual({
            errors: "bad payload2",
            warnings: [],
        });
    });
});

/*
describe("Decode downlink", () => {
    examples.forEach((example) => {
        if (example.type === "downlink-decode") {
            it(example.description, () => {
                // Given
                const input = {
                    bytes: example.input.bytes,
                    fPort: example.input.fPort,
                };

                if (example.input.recvTime !== undefined) {
                    input.recvTime = example.input.recvTime;
                }

                // When
                const result = driver.decodeDownlink(input);

                // Then
                const expected = example.output;
                expect(result).toStrictEqual(expected);
            });
        }
    });
});*/

describe("Encode downlink", () => {
    examples.forEach((example) => {
        if (example.type === "downlink-encode") {
            it(example.description, () => {
                // When
                const result = driver.encodeDownlink(example.input);

                // Then
                const expected = example.output;
                expect(result).toStrictEqual(expected);
            });
        }
    });
});
