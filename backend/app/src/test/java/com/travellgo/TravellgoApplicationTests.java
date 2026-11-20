package com.travellgo;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("dev")
class TravellgoApplicationTests {

    @Test
    void contextLoads() {
        // Verifies the Spring application context loads without failure
    }
}
