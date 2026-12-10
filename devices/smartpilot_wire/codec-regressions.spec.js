const fs = require("fs");
const path = require("path");
const vm = require("vm");

const codec = require("../../codec/decode_uplink.js");
const tools = require("../../utilities/_CommonTools.js");

function evaluateWrapper(wrapper) {
    const context = {};
    vm.createContext(context);
    vm.runInContext(`
        var driver = {
            decodeUplink: function (input) {
                return { data: { value: input.value }, warnings: [] };
            },
            decodeModbusWithoutHeader: function (_input, output) {
                return output;
            }
        };
        this.decodeUplink = driver.decodeUplink;
        ${wrapper}
    `, context);
    return context;
}

describe("ChirpStack regressions", () => {
    it.each([
        ["missing input", undefined],
        ["empty byte array", { bytes: [], fPort: 125 }],
        ["empty hexadecimal string", { bytes: "", fPort: 125 }],
        ["whitespace-only hexadecimal string", { bytes: " \t\r\n", fPort: 125 }],
        ["LoRaWAN port 0", { bytes: [1, 2, 3], fPort: 0 }],
        ["hexadecimal validation on LoRaWAN port 0", { bytes: "zz", fPort: 0 }],
    ])("ignores %s", (_description, input) => {
        expect(codec.watteco_decodeUplink(input, [], {}, {})).toStrictEqual({
            data: {},
            warnings: [],
        });
    });

    it("installs the default readable wrapper in a global-script context", () => {
        const context = evaluateWrapper(tools.DEFAULT_DECODE_UPLINK_WRAPPER);

        expect(context.decodeUplink).toBe(context.driver.decodeUplink);
        expect(context.decodeUplink).not.toBe(context.driver.decodeUplinkInter);
        expect(context.decodeUplink({ value: 42 }).data.value).toBe(42);
    });

    it.each([
        "modbus_leaf'o",
        "modbus_no_header",
        "modbus_soil'o",
    ])("installs the %s wrapper in a global-script context", (device) => {
        const wrapperPath = path.resolve(
            __dirname,
            "..",
            device,
            "decode_uplink_wrapper.js"
        );
        const context = evaluateWrapper(fs.readFileSync(wrapperPath, "utf8"));

        expect(context.decodeUplink).toBe(context.driver.decodeUplink);
        expect(context.decodeUplink).not.toBe(context.driver.decodeUplinkInter);
    });
});

describe("Hexadecimal uplink input", () => {
    const recvTime = "2026-09-28T15:00:00Z";

    it.each([
        "310a000c0055394201e577",
        "310A 00 0C 00 55 39 42 01 E5 77",
        "31:0a:00:0c:00:55:39:42:01:e5:77",
        "\t31:0a00\r\n0c : 0055394201e577 ",
    ])("decodes %j like a byte array", (bytes) => {
        const expected = codec.watteco_decodeUplink({
            bytes: [0x31, 0x0a, 0, 0x0c, 0, 0x55, 0x39, 0x42, 0x01, 0xe5, 0x77],
            fPort: 125,
            recvTime,
        }, [], {}, {});

        expect(codec.watteco_decodeUplink({ bytes, fPort: 125, recvTime }, [], {}, {}))
            .toStrictEqual(expected);
    });

    it.each(["zz", "0", "3 1", "3:1", "31z0a", "31ù0a", ":31", "31:", "31::0a"])(
        "rejects malformed input %j", (bytes) => {
            expect(codec.watteco_decodeUplink({ bytes, fPort: 125, recvTime }, [], {}, {}))
                .toStrictEqual({ errors: "invalid hexadecimal payload", warnings: [] });
        }
    );
});
