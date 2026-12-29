import java.util.regex.Pattern;
record WorkflowStatus(String step, int waitingDays) {} interface Svc { Ticket getVisible(String n); } interface Wf { WorkflowStatus getStatus(String n); } static Svc service = n -> ticket(n, "ravi"); static Wf workflow = n -> new WorkflowStatus("Technical Review", 9);
public void check() { same("State: OPEN\nWorkflow step: Technical Review\nWaiting days: 9\nLog: assignee [EMAIL] is disabled\n", buildContext("TCK-102", "assignee lee.smith+x@mail.example.com is disabled")); }
