public void check() { var s = Set.of("TG-07#4.2"); same("The assignee is disabled. (Source: TG-07#4.2)", verified(new Answer("The assignee is disabled.", "TG-07#4.2"), s)); yes(verified(new Answer("Restart the queue.", "TG-07#9.8"), s).startsWith("No reliable explanation found."), "invented source"); }
// before
// after
