package com.travellgo;

import com.travellgo.common.dto.ErrorResponse;
import com.travellgo.common.exception.ConflictException;
import com.travellgo.common.exception.GlobalExceptionHandler;
import com.travellgo.common.exception.ResourceNotFoundException;
import com.travellgo.config.SecurityExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.access.AccessDeniedException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();
    private final SecurityExceptionHandler securityHandler = new SecurityExceptionHandler();

    @Test
    void mapsNotFoundAndConflictAndAccessDeniedCleanly() {
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/v1/stays/missing");

        ResponseEntity<ErrorResponse> notFound =
                handler.handleBusinessException(new ResourceNotFoundException("Stay missing"), req);
        assertEquals(HttpStatus.NOT_FOUND, notFound.getStatusCode());
        assertNotNull(notFound.getBody());
        assertEquals("Stay missing", notFound.getBody().getDetail());

        ResponseEntity<ErrorResponse> conflict =
                handler.handleBusinessException(new ConflictException("Dates held"), req);
        assertEquals(HttpStatus.CONFLICT, conflict.getStatusCode());

        ResponseEntity<ErrorResponse> forbidden =
                securityHandler.handleAccessDenied(new AccessDeniedException("Denied"), req);
        assertEquals(HttpStatus.FORBIDDEN, forbidden.getStatusCode());

        ResponseEntity<ErrorResponse> dbConflict =
                handler.handleDataIntegrity(new DataIntegrityViolationException("unique_violation"), req);
        assertEquals(HttpStatus.CONFLICT, dbConflict.getStatusCode());
    }
}
