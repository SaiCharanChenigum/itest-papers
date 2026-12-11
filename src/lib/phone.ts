import {
    getCountries,
    getCountryCallingCode,
    parsePhoneNumberFromString,
    getExampleNumber,
    type CountryCode,
} from "libphonenumber-js";
import examples from "libphonenumber-js/examples.mobile.json";

export interface CountryCodeOption {
    code: CountryCode;
    name: string;
    dialCode: string;
}

const regionNames =
    typeof Intl !== "undefined" && typeof Intl.DisplayNames !== "undefined"
        ? new Intl.DisplayNames(["en"], { type: "region" })
        : null;

function getCountryName(code: CountryCode): string {
    try {
        return regionNames?.of(code) || code;
    } catch {
        return code;
    }
}

// Build full list of all ~245 countries supported by libphonenumber-js, with India first and the rest alphabetical
export const COUNTRY_CODES: CountryCodeOption[] = getCountries()
    .map((code) => ({
        code,
        name: getCountryName(code),
        dialCode: `+${getCountryCallingCode(code)}`,
    }))
    .sort((a, b) => {
        if (a.code === "IN") return -1;
        if (b.code === "IN") return 1;
        return a.name.localeCompare(b.name);
    });

export const DEFAULT_COUNTRY: CountryCodeOption =
    COUNTRY_CODES.find((c) => c.code === "IN") || COUNTRY_CODES[0];

export function findCountryByCode(code?: string): CountryCodeOption {
    if (!code) return DEFAULT_COUNTRY;
    return COUNTRY_CODES.find((c) => c.code === code.toUpperCase()) || DEFAULT_COUNTRY;
}

export function findCountryByDialCode(dialCode?: string): CountryCodeOption {
    if (!dialCode) return DEFAULT_COUNTRY;
    return COUNTRY_CODES.find((c) => c.dialCode === dialCode) || DEFAULT_COUNTRY;
}

export function getExamplePlaceholder(countryCode: CountryCode): string {
    try {
        const example = getExampleNumber(countryCode, examples);
        if (example) {
            return example.formatNational();
        }
    } catch {
        // Fallback below
    }
    return "Phone number";
}

/**
 * Split a stored or typed phone string into { countryCode, dialCode, localNumber }.
 */
export function parsePhoneNumber(rawPhone: string): {
    countryCode: CountryCode;
    dialCode: string;
    localNumber: string;
} {
    const trimmed = (rawPhone || "").trim();
    if (!trimmed) {
        return {
            countryCode: DEFAULT_COUNTRY.code,
            dialCode: DEFAULT_COUNTRY.dialCode,
            localNumber: "",
        };
    }

    const parsed = parsePhoneNumberFromString(trimmed, DEFAULT_COUNTRY.code);
    if (parsed && parsed.country) {
        return {
            countryCode: parsed.country,
            dialCode: `+${parsed.countryCallingCode}`,
            localNumber: parsed.nationalNumber,
        };
    }

    // Fallback: match longest dial code prefix if user is mid-typing with "+"
    const compact = trimmed.replace(/[\s\-()]/g, "");
    if (compact.startsWith("+")) {
        const sortedByDial = [...COUNTRY_CODES].sort(
            (a, b) => b.dialCode.length - a.dialCode.length
        );
        for (const c of sortedByDial) {
            if (compact.startsWith(c.dialCode)) {
                return {
                    countryCode: c.code,
                    dialCode: c.dialCode,
                    localNumber: compact.slice(c.dialCode.length).replace(/\D/g, ""),
                };
            }
        }
    }

    return {
        countryCode: DEFAULT_COUNTRY.code,
        dialCode: DEFAULT_COUNTRY.dialCode,
        localNumber: compact.replace(/\D/g, ""),
    };
}

export interface PhoneValidationResult {
    valid: boolean;
    e164: string;
    error?: string;
}

/**
 * Validate a phone number across all ~245 countries using Google's libphonenumber-js.
 * Accepts either a full E.164 string ("+919876543210") or local digits + countryCode/dialCode.
 */
export function validatePhoneNumber(
    rawPhone: string,
    explicitCountryOrDialCode?: string
): PhoneValidationResult {
    const trimmed = (rawPhone || "").trim();
    if (!trimmed) {
        return {
            valid: false,
            e164: "",
            error: "Phone number is required.",
        };
    }

    let country: CountryCodeOption = DEFAULT_COUNTRY;
    if (explicitCountryOrDialCode) {
        country = explicitCountryOrDialCode.startsWith("+")
            ? findCountryByDialCode(explicitCountryOrDialCode)
            : findCountryByCode(explicitCountryOrDialCode);
    } else if (trimmed.startsWith("+")) {
        const parsedInfo = parsePhoneNumber(trimmed);
        country = findCountryByCode(parsedInfo.countryCode);
    }

    const inputToValidate = trimmed.startsWith("+")
        ? trimmed
        : `${country.dialCode}${trimmed.replace(/\D/g, "")}`;

    const parsed = parsePhoneNumberFromString(inputToValidate, country.code);

    if (!parsed || !parsed.isValid()) {
        const example = getExamplePlaceholder(country.code);
        return {
            valid: false,
            e164: parsed?.number || inputToValidate,
            error: `Enter a valid ${country.name} (${country.dialCode}) number${example !== "Phone number" ? `, e.g. ${example}` : ""}.`,
        };
    }

    return {
        valid: true,
        e164: parsed.number,
    };
}
