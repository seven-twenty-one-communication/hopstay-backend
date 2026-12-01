package com.travellgo.auth;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtTokenService jwtTokenService;
    private final JdbcTemplate jdbcTemplate;

    public JwtAuthenticationFilter(JwtTokenService jwtTokenService, JdbcTemplate jdbcTemplate) {
        this.jwtTokenService = jwtTokenService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        try {
            Claims claims = jwtTokenService.parse(header.substring(7)).getPayload();
            UUID userId = UUID.fromString(claims.getSubject());
            UUID sessionId = UUID.fromString(claims.get("sid", String.class));
            Boolean active = jdbcTemplate.queryForObject("""
                    SELECT EXISTS (
                        SELECT 1 FROM auth_sessions
                        WHERE id = ? AND user_id = ? AND revoked_at IS NULL
                          AND expires_at > CURRENT_TIMESTAMP
                    )
                    """, Boolean.class, sessionId, userId);
            if (!Boolean.TRUE.equals(active)) {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
                return;
            }

            List<?> roles = claims.get("roles", List.class);
            var authorities = roles.stream()
                    .map(String.class::cast)
                    .map(SimpleGrantedAuthority::new)
                    .toList();
            var authentication = new UsernamePasswordAuthenticationToken(
                    new AuthenticatedUser(userId, sessionId), null, authorities);
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (JwtException | IllegalArgumentException ex) {
            SecurityContextHolder.clearContext();
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
            return;
        }

        filterChain.doFilter(request, response);
    }

    public record AuthenticatedUser(UUID userId, UUID sessionId) {
    }
}
