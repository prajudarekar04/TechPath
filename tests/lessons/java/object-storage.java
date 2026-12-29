interface Files_ { Optional<StoredFile> findById(long id); } static class StoredFile { String getTicketNumber() { return "TCK-102"; } String getObjectKey() { return "a/b.pdf"; } }
static Files_ fileRepository = id -> Optional.of(new StoredFile()); interface Access { void requireReadAccess(String u, String n); } static Access accessService = (u, n) -> {}; static S3Presigner presigner;
public void check() {
  presigner = S3Presigner.builder().region(software.amazon.awssdk.regions.Region.EU_CENTRAL_1).credentialsProvider(software.amazon.awssdk.auth.credentials.StaticCredentialsProvider.create(software.amazon.awssdk.auth.credentials.AwsBasicCredentials.create("example", "example"))).build();
  var url = link(1, () -> "ravi").get("url"); yes(url.contains("smartdesk-files") && url.contains("a/b.pdf") && url.contains("X-Amz-Expires=300"), url);
}
