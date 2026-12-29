static LlmClient llm;
public void check() { llm = (s, u) -> " workflow\n"; same(Team.WORKFLOW, route("x")); llm = (s, u) -> "It is a workflow problem"; same(Team.UNKNOWN, route("x")); same("It is a workflow problem", explain("x")); }
