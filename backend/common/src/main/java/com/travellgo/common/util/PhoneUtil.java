package com.travellgo.common.util;

import java.util.regex.Pattern;

/**
 * Utility for Indian E.164 phone numbers (+91 followed by 10 digits starting with 6, 7, 8, or 9).
 */
public final class PhoneUtil {

    private static final Pattern INDIAN_PHONE_PATTERN = Pattern.compile("^\\+91[6-9]\\d{9}$");
    private static final Pattern TEN_DIGIT_INDIAN_PATTERN = Pattern.compile("^[6-9]\\d{9}$");

    private PhoneUtil() {}

    /**
     * Validates whether a given phone number matches Indian mobile E.164 format.
     */
    public static boolean isValidIndianPhone(String phoneNumber) {
        if (phoneNumber == null || phoneNumber.isBlank()) {
            return false;
        }
        return INDIAN_PHONE_PATTERN.matcher(phoneNumber.trim()).matches();
    }

    /**
     * Normalizes a phone number to standard E.164 format (+91XXXXXXXXXX).
     * Strips whitespace, dashes, leading 0.
     */
    public static String normalize(String rawPhone) {
        if (rawPhone == null || rawPhone.isBlank()) {
            return null;
        }
        String cleaned = rawPhone.replaceAll("[\\s\\-\\(\\)]", "").trim();
        if (cleaned.startsWith("0")) {
            cleaned = cleaned.substring(1);
        }
        if (cleaned.startsWith("+91")) {
            return cleaned;
        }
        if (cleaned.startsWith("91") && cleaned.length() == 12) {
            return "+" + cleaned;
        }
        if (TEN_DIGIT_INDIAN_PATTERN.matcher(cleaned).matches()) {
            return "+91" + cleaned;
        }
        return cleaned;
    }
}
