static String toJson(String a, String b) { return JsonMapper.builder().build().writeValueAsString(Map.of("a", a)); }
