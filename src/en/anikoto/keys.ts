// AniKoto keys that the embed hosts rotate. Port of Spyou/zangetsu-providers providers/anikoto.js v1.0.9 (MIT, (c) Spyou).
//
// Every rotating secret of this source lives here, so a key change is a one-line fix.

/**
 * MegaPlay/VidWish encrypt getSources(New) into an AES-CBC `enc` blob with the player's defaults
 * (newclient.min.js TRUST_AES_KEY / TRUST_AES_IV). The key is zero-padded to 32 bytes (AES-256),
 * the IV to 16.
 */
export const MEGA_AES_KEY = "i?LMTAx0Q6,:}50U";
export const MEGA_AES_IV = "W0;27ToaUpl_P%'c";
