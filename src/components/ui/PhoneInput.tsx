"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Input } from "@/components/ui/Input";
import { CheckCircle2, AlertCircle, ChevronDown, Search, X } from "lucide-react";
import {
    COUNTRY_CODES,
    findCountryByCode,
    getExamplePlaceholder,
    parsePhoneNumber,
    validatePhoneNumber,
    type CountryCodeOption,
} from "@/lib/phone";
import type { CountryCode } from "libphonenumber-js";

interface PhoneInputProps {
    id?: string;
    name?: string;
    value: string;
    onChange: (e164Value: string) => void;
    required?: boolean;
    disabled?: boolean;
    className?: string;
    externalError?: string;
}

export function PhoneInput({
    id = "phone",
    name = "phone",
    value,
    onChange,
    required = false,
    disabled = false,
    className = "",
    externalError,
}: PhoneInputProps) {
    const initial = parsePhoneNumber(value);
    const [countryCode, setCountryCode] = useState<CountryCode>(initial.countryCode);
    const [localNumber, setLocalNumber] = useState(initial.localNumber);
    const [touched, setTouched] = useState(false);

    // Searchable dropdown state
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const containerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    // Sync if parent updates `value` externally (e.g. loading saved address)
    useEffect(() => {
        if (!value) return;
        const parsed = parsePhoneNumber(value);
        const currentCountry = findCountryByCode(countryCode);
        if (`${parsed.dialCode}${parsed.localNumber}` !== `${currentCountry.dialCode}${localNumber}`) {
            setCountryCode(parsed.countryCode);
            setLocalNumber(parsed.localNumber);
        }
    }, [value]);

    // Close dropdown on outside click or Escape
    useEffect(() => {
        if (!dropdownOpen) return;

        const handleOutsideClick = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setDropdownOpen(false);
            }
        };
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setDropdownOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [dropdownOpen]);

    // Auto-focus search input when dropdown opens
    useEffect(() => {
        if (dropdownOpen) {
            setSearchQuery("");
            setTimeout(() => searchInputRef.current?.focus(), 10);
        }
    }, [dropdownOpen]);

    const filteredCountries = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return COUNTRY_CODES;
        return COUNTRY_CODES.filter(
            (c) =>
                c.name.toLowerCase().includes(q) ||
                c.code.toLowerCase().includes(q) ||
                c.dialCode.includes(q)
        );
    }, [searchQuery]);

    const country = findCountryByCode(countryCode);
    const placeholder = useMemo(() => getExamplePlaceholder(country.code), [country.code]);
    const validation = validatePhoneNumber(localNumber, country.code);

    const showValidationError =
        (touched || Boolean(externalError)) && localNumber.length > 0 && !validation.valid;
    const showRequiredError = touched && required && localNumber.length === 0;
    const displayError =
        externalError || (showValidationError || showRequiredError ? validation.error : undefined);

    const handleSelectCountry = (selected: CountryCodeOption) => {
        setCountryCode(selected.code);
        setDropdownOpen(false);
        const cleanDigits = localNumber.replace(/\D/g, "");
        onChange(cleanDigits ? `${selected.dialCode}${cleanDigits}` : "");
    };

    const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 15);
        setLocalNumber(digitsOnly);
        onChange(digitsOnly ? `${country.dialCode}${digitsOnly}` : "");
    };

    return (
        <div ref={containerRef} className={`space-y-1.5 relative ${className}`}>
            <div className="flex items-stretch gap-2">
                {/* Searchable Country Code Trigger */}
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    aria-haspopup="listbox"
                    aria-expanded={dropdownOpen}
                    className="h-10 rounded-md border border-input bg-background px-2.5 text-sm font-medium text-foreground hover:bg-accent/50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 shrink-0 inline-flex items-center gap-1.5 min-w-[96px] justify-between disabled:opacity-50"
                >
                    <span className="truncate">
                        {country.code} {country.dialCode}
                    </span>
                    <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
                </button>

                {/* Phone Number Input */}
                <div className="relative flex-1">
                    <Input
                        id={id}
                        name={name}
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        required={required}
                        disabled={disabled}
                        value={localNumber}
                        onChange={handleNumberChange}
                        onBlur={() => setTouched(true)}
                        placeholder={placeholder}
                        className={`pr-8 ${
                            displayError
                                ? "border-red-400 focus-visible:ring-red-400"
                                : localNumber.length > 0 && validation.valid
                                    ? "border-emerald-500/70 focus-visible:ring-emerald-500/40"
                                    : ""
                        }`}
                    />
                    {localNumber.length > 0 && (
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                            {validation.valid ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            ) : touched ? (
                                <AlertCircle className="h-4 w-4 text-red-500" />
                            ) : null}
                        </span>
                    )}
                </div>
            </div>

            {/* Searchable Country Dropdown */}
            {dropdownOpen && (
                <div className="absolute left-0 top-11 z-50 w-72 max-w-[calc(100vw-2.5rem)] rounded-xl border border-border bg-white shadow-xl overflow-hidden">
                    <div className="p-2 border-b border-border bg-slate-50 flex items-center gap-2">
                        <Search className="h-4 w-4 text-slate-400 shrink-0" />
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search country or code (e.g. +971)..."
                            className="w-full text-sm bg-transparent focus:outline-none text-slate-900 placeholder:text-slate-400"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                className="text-slate-400 hover:text-slate-600 p-0.5"
                                aria-label="Clear search"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    <ul
                        role="listbox"
                        className="max-h-60 overflow-y-auto py-1 divide-y divide-slate-100"
                    >
                        {filteredCountries.length === 0 ? (
                            <li className="px-3 py-4 text-xs text-center text-slate-500">
                                No matching country found
                            </li>
                        ) : (
                            filteredCountries.map((c) => {
                                const isSelected = c.code === country.code;
                                return (
                                    <li key={c.code}>
                                        <button
                                            type="button"
                                            role="option"
                                            aria-selected={isSelected}
                                            onClick={() => handleSelectCountry(c)}
                                            className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                                                isSelected
                                                    ? "bg-teal-50 text-teal-800 font-semibold"
                                                    : "text-slate-700 hover:bg-slate-50"
                                            }`}
                                        >
                                            <span className="truncate">
                                                {c.name}{" "}
                                                <span className="text-xs text-slate-400">({c.code})</span>
                                            </span>
                                            <span className="text-xs font-mono font-semibold text-slate-600 shrink-0">
                                                {c.dialCode}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })
                        )}
                    </ul>
                </div>
            )}

            {displayError ? (
                <p className="text-xs text-red-600 font-medium">{displayError}</p>
            ) : (
                <p className="text-[11px] text-muted-foreground">
                    {country.name} ({country.dialCode})
                </p>
            )}
        </div>
    );
}
