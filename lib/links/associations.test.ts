import { describe, expect, it } from "vitest";
import {
  DEFAULT_IOS_APP_ID,
  androidAssociation,
  appleAssociation,
} from "./associations";

describe("native deep link associations", () => {
  it("does not advertise an unsigned Android identity", () => {
    expect(androidAssociation({})).toEqual([]);
    expect(
      androidAssociation({ ANDROID_APP_SHA256_FINGERPRINTS: "bad" }),
    ).toEqual([]);
  });
  it("publishes only complete certificate fingerprints", () => {
    const fingerprint = Array(32).fill("AB").join(":");
    expect(
      androidAssociation({ ANDROID_APP_SHA256_FINGERPRINTS: fingerprint })[0],
    ).toEqual({
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: "com.farm2fork.app",
        sha256_cert_fingerprints: [fingerprint],
      },
    });
  });
  it("only associates explicit Apple identities and deep-link paths", () => {
    expect(appleAssociation({}).applinks.details).toEqual([]);
    expect(
      appleAssociation({ IOS_APP_IDS: `bad,${DEFAULT_IOS_APP_ID}` })
        .applinks.details,
    ).toEqual([
      {
        appIDs: [DEFAULT_IOS_APP_ID],
        components: [
          {
            "/": "/trace/*",
            comment: "Blockchain product and order provenance links",
          },
          {
            "/": "/orders/*",
            comment: "Private order detail deep links",
          },
          {
            "/": "/product/*",
            comment: "Shared marketplace product links",
          },
        ],
      },
    ]);
  });
});
