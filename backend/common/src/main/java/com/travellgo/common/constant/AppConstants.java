package com.travellgo.common.constant;

public final class AppConstants {

    private AppConstants() {}

    public static final String CURRENCY_INR = "INR";
    public static final String ZONE_ID_IST = "Asia/Kolkata";

    // Regular Expression Constants
    public static final String REGEX_INDIAN_PHONE = "^\\+91[6-9]\\d{9}$";
    public static final String REGEX_PAN_NUMBER = "^[A-Z]{5}[0-9]{4}[A-Z]{1}$";
    public static final String REGEX_GSTIN = "^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$";
    public static final String REGEX_IFSC_CODE = "^[A-Z]{4}0[A-Z0-9]{6}$";
    public static final String REGEX_PINCODE = "^[1-9][0-9]{5}$";

    // Header Constants
    public static final String HEADER_CORRELATION_ID = "X-Correlation-Id";
    public static final String HEADER_USER_ID = "X-User-Id";
    public static final String HEADER_USER_ROLE = "X-User-Role";
}
