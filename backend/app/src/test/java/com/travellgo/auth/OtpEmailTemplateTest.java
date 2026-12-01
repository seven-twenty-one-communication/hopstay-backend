package com.travellgo.auth;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class OtpEmailTemplateTest {
    @Test
    void rendersBrandCodeAndExpiryForEmailClients() {
        String html = OtpEmailTemplate.render("042817", 5);

        assertThat(html)
                .contains("<meta name=\"viewport\"")
                .contains("Indian Travelgo")
                .contains("042817")
                .contains("expires in 5 minutes")
                .contains("never share it with anyone");
    }

    @Test
    void escapesDynamicTemplateValues() {
        String html = OtpEmailTemplate.render("<code>", 5);

        assertThat(html).contains("&lt;code&gt;").doesNotContain("<code>");
    }
}
