package com.hopstay.auth;

import java.time.Duration;

public interface OtpSender {
    OtpChannel channel();

    void send(String target, String code, Duration validity);
}
