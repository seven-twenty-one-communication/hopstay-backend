package com.travellgo.common.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Locale;

/**
 * Utility for Indian Rupee and Paise monetary calculations and formatting.
 * 1 INR = 100 paise. All database entities store money as BIGINT (paise).
 */
public final class MoneyUtil {

    private MoneyUtil() {}

    /**
     * Converts paise to Rupees as BigDecimal with 2 decimal places.
     */
    public static BigDecimal paiseToRupees(Long paise) {
        if (paise == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return BigDecimal.valueOf(paise).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    /**
     * Converts Rupees (BigDecimal) to paise (Long).
     */
    public static Long rupeesToPaise(BigDecimal rupees) {
        if (rupees == null) {
            return 0L;
        }
        return rupees.multiply(BigDecimal.valueOf(100)).setScale(0, RoundingMode.HALF_UP).longValue();
    }

    /**
     * Formats paise into Indian Rupee display format (e.g. ₹1,25,000.00).
     */
    public static String formatINR(Long paise) {
        if (paise == null) {
            return "₹0.00";
        }
        BigDecimal rupees = paiseToRupees(paise);
        DecimalFormatSymbols symbols = new DecimalFormatSymbols(new Locale("en", "IN"));
        symbols.setCurrencySymbol("₹");
        DecimalFormat format = new DecimalFormat("₹##,##,##0.00", symbols);
        return format.format(rupees);
    }
}
