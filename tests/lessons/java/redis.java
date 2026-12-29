interface Q { String loadAsJson(String n); } static Q summaryQuery; static StringRedisTemplate redis;
public void check() {
  var store = new HashMap<String, String>(); redis = Mockito.mock(StringRedisTemplate.class); var ops = (ValueOperations<String, String>) Mockito.mock(ValueOperations.class); Mockito.when(redis.opsForValue()).thenReturn(ops);
  Mockito.when(ops.get(Mockito.any())).thenAnswer(i -> store.get(i.getArgument(0))); Mockito.doAnswer(i -> store.put(i.getArgument(0), i.getArgument(1))).when(ops).set(Mockito.any(), Mockito.any(), Mockito.eq(TTL)); Mockito.when(redis.delete("ticket:summary:TCK-102")).thenAnswer(i -> store.remove("ticket:summary:TCK-102") != null);
  var loads = new int[1]; summaryQuery = n -> "{" + ++loads[0] + "}"; same("{1}", getSummaryJson("TCK-102")); same("{1}", getSummaryJson("TCK-102")); forgetSummary("TCK-102"); same("{2}", getSummaryJson("TCK-102"));
}
