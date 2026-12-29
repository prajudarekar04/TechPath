record Chunk(String section) {} static CurrentUser testUser = new CurrentUser("ravi", Set.of("all")); static Retriever retriever = (q, u) -> List.of(new Chunk("4.2 Disabled assignee"));
public void check() { findsDisabledAssigneeSection(); retriever = (q, u) -> List.of(); fails(AssertionError.class, this::findsDisabledAssigneeSection); }
