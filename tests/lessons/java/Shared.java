package lessons;

import java.time.*;
import java.util.*;
import java.util.function.Supplier;

/** Small stand-ins for the parts of SmartDesk that many lessons use, and the start of the checks. */
public class Shared {
    static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger("lesson");
    static final Clock clock = Clock.fixed(Instant.parse("2026-03-02T09:15:00Z"), ZoneOffset.UTC);

    public enum TicketState { OPEN, UNDER_REVIEW, APPROVED, IMPLEMENTATION, RESOLVED, CANCELLED }
    public enum State { OPEN, UNDER_REVIEW, APPROVED }
    public record CurrentUser(String id, Set<String> groups) {}
    public interface LlmClient { String complete(String system, String user); }

    public static class LlmException extends RuntimeException { public LlmException(String m) { super(m); } }
    public static class NotFoundException extends RuntimeException { public NotFoundException(String m) { super(m); } }
    public static class ConflictException extends RuntimeException { public ConflictException(String m) { super(m); } }
    public static class TicketNotFoundException extends RuntimeException { public TicketNotFoundException(String n) { super("Ticket " + n + " not found"); } }

    public static class Ticket {
        String number, title, owner; TicketState state = TicketState.OPEN; boolean confidential;
        public Ticket(String number, String title, String owner) { this.number = number; this.title = title; this.owner = owner; }
        public String getNumber() { return number; }
        public String getTitle() { return title; }
        public String getOwner() { return owner; }
        public String getPriority() { return "HIGH"; }
        public Long getId() { return 1L; }
        public TicketState getState() { return state; }
        public boolean isConfidential() { return confidential; }
        public void setState(Object s) { state = TicketState.valueOf(s.toString()); }
        public void submitForReview() { if (state != TicketState.OPEN) throw new IllegalStateException(number + " is " + state); state = TicketState.UNDER_REVIEW; }
    }
    static Ticket ticket(String number, String owner) { return new Ticket(number, "Update checkout page layout", owner); }

    static void same(Object expected, Object actual) { if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + ", got " + actual); }
    static void near(double expected, double actual, double by) { if (Math.abs(expected - actual) > by) throw new AssertionError("expected about " + expected + ", got " + actual); }
    static void yes(boolean b, String what) { if (!b) throw new AssertionError(what); }
    interface Code { void run() throws Exception; }
    static void fails(Class<? extends Throwable> type, Code code) {
        try { code.run(); } catch (Throwable t) { if (type.isInstance(t)) return; throw new AssertionError("expected " + type.getSimpleName() + ", got " + t, t); }
        throw new AssertionError("expected " + type.getSimpleName() + ", but nothing was thrown");
    }
    static String printed(Code code) throws Exception {
        var old = System.out; var bytes = new java.io.ByteArrayOutputStream(); System.setOut(new java.io.PrintStream(bytes, true));
        try { code.run(); } finally { System.setOut(old); }
        return bytes.toString();
    }
    /** Runs code as a logged-in user. */
    static <T> T as(String user, String role, Supplier<T> code) {
        var ctx = org.springframework.security.core.context.SecurityContextHolder.createEmptyContext(); var auth = new org.springframework.security.authentication.TestingAuthenticationToken(user, "", "ROLE_" + role); auth.setAuthenticated(true); ctx.setAuthentication(auth);
        org.springframework.security.core.context.SecurityContextHolder.setContext(ctx);
        try { return code.get(); } finally { org.springframework.security.core.context.SecurityContextHolder.clearContext(); }
    }

    public void lesson() throws Exception {}
    public void check() throws Exception {}

    public static void main(String[] names) throws Exception {
        ((ch.qos.logback.classic.Logger) org.slf4j.LoggerFactory.getLogger("ROOT")).setLevel(ch.qos.logback.classic.Level.ERROR);
        var out = System.out;
        for (String n : names) {
            String result;
            try {
                var type = Class.forName("lessons." + n); var x = (Shared) type.getDeclaredConstructor().newInstance();
                if (type.getDeclaredField("RUNS").getBoolean(null)) { x.lesson(); x.check(); result = "ran"; } else result = "compiled";
            } catch (Throwable t) {
                var s = new java.io.StringWriter(); t.printStackTrace(new java.io.PrintWriter(s)); result = String.join("\\n", s.toString().lines().limit(6).toList());
            }
            out.println("@" + n + " " + result);
        }
        System.exit(0);
    }
}
