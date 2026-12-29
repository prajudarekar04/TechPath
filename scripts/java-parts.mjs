// Lesson code mixes classes, methods and single statements. This puts each part where Java allows it.
const IMPORTS = Object.fromEntries(`
java.io.File java.io.IOException java.math.BigDecimal java.net.URI java.net.http.HttpClient java.net.http.HttpRequest java.net.http.HttpResponse
java.net.http.HttpRequest.BodyPublishers java.net.http.HttpResponse.BodyHandlers java.sql.Timestamp java.util.regex.Matcher java.util.concurrent.atomic.AtomicBoolean java.util.concurrent.ConcurrentHashMap
java.time.Clock java.time.Duration java.time.Instant java.time.LocalDate java.time.LocalDateTime java.time.ZoneOffset java.time.temporal.ChronoUnit java.security.Principal java.util.function.Consumer
org.slf4j.Logger org.slf4j.LoggerFactory org.slf4j.MDC jakarta.servlet.FilterChain jakarta.servlet.ServletException jakarta.servlet.http.HttpServletRequest jakarta.servlet.http.HttpServletResponse
jakarta.validation.Valid jakarta.validation.Validator jakarta.validation.Validation jakarta.validation.ConstraintViolation jakarta.validation.constraints.NotBlank jakarta.validation.constraints.Size jakarta.validation.constraints.Min jakarta.validation.constraints.Max
org.springframework.boot.SpringApplication org.springframework.boot.autoconfigure.SpringBootApplication org.springframework.context.annotation.Bean org.springframework.context.annotation.Configuration
org.springframework.context.annotation.AnnotationConfigApplicationContext org.springframework.context.ApplicationEventPublisher org.springframework.beans.factory.annotation.Qualifier
org.springframework.stereotype.Component org.springframework.stereotype.Service org.springframework.scheduling.annotation.Scheduled org.springframework.transaction.annotation.Transactional org.springframework.transaction.event.TransactionalEventListener
org.springframework.cache.annotation.Cacheable org.springframework.cache.annotation.CacheEvict org.springframework.cache.annotation.EnableCaching org.springframework.cache.CacheManager org.springframework.cache.concurrent.ConcurrentMapCacheManager
org.springframework.data.jpa.repository.JpaRepository org.springframework.data.redis.core.StringRedisTemplate org.springframework.data.redis.core.ValueOperations
org.springframework.jdbc.core.JdbcTemplate org.springframework.jdbc.core.RowMapper org.springframework.jdbc.core.namedparam.MapSqlParameterSource org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate
org.springframework.http.HttpStatus org.springframework.http.HttpMethod org.springframework.http.ProblemDetail org.springframework.http.ResponseEntity org.springframework.http.MediaType
org.springframework.web.bind.annotation.RestController org.springframework.web.bind.annotation.RestControllerAdvice org.springframework.web.bind.annotation.ExceptionHandler org.springframework.web.bind.annotation.RequestMapping
org.springframework.web.bind.annotation.GetMapping org.springframework.web.bind.annotation.PostMapping org.springframework.web.bind.annotation.PathVariable org.springframework.web.bind.annotation.RequestParam org.springframework.web.bind.annotation.RequestBody
org.springframework.web.client.RestClient org.springframework.web.client.RestClientException org.springframework.web.client.HttpClientErrorException org.springframework.web.filter.OncePerRequestFilter org.springframework.web.server.ResponseStatusException
org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler
org.springframework.security.access.AccessDeniedException org.springframework.security.access.prepost.PreAuthorize org.springframework.security.config.Customizer org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity
org.springframework.security.config.annotation.web.builders.HttpSecurity org.springframework.security.config.http.SessionCreationPolicy org.springframework.security.core.Authentication org.springframework.security.core.context.SecurityContextHolder
org.springframework.security.web.SecurityFilterChain org.springframework.security.authentication.TestingAuthenticationToken org.springframework.security.test.context.support.WithMockUser
tools.jackson.databind.ObjectMapper tools.jackson.core.JacksonException tools.jackson.databind.json.JsonMapper
io.micrometer.core.instrument.MeterRegistry io.micrometer.core.instrument.Timer io.micrometer.core.instrument.simple.SimpleMeterRegistry io.micrometer.observation.Observation io.micrometer.observation.ObservationRegistry
org.apache.pdfbox.Loader org.apache.pdfbox.pdmodel.PDDocument org.apache.pdfbox.text.PDFTextStripper
software.amazon.awssdk.services.s3.model.GetObjectRequest software.amazon.awssdk.services.s3.presigner.S3Presigner
org.junit.jupiter.api.Test org.junit.jupiter.api.Tag org.junit.jupiter.api.RepeatedTest org.junit.jupiter.api.extension.ExtendWith org.mockito.Mock org.mockito.InjectMocks org.mockito.Mockito org.mockito.MockitoAnnotations org.mockito.junit.jupiter.MockitoExtension
`.trim().split(/\s+/).map((x) => [x.split('.').at(-1), x]))
const STATIC = { assertEquals: 'org.junit.jupiter.api.Assertions', assertTrue: 'org.junit.jupiter.api.Assertions', assertThrows: 'org.junit.jupiter.api.Assertions', assertThat: 'org.assertj.core.api.Assertions', when: 'org.mockito.Mockito', verify: 'org.mockito.Mockito', verifyNoInteractions: 'org.mockito.Mockito', mock: 'org.mockito.Mockito', any: 'org.mockito.ArgumentMatchers' }

/** Hides comments and texts, so that brackets and words in them do not count. The length stays the same. */
export const bare = (s) => s.replace(/"""[\s\S]*?"""|\/\/.*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, (m) => m.replace(/[^\n]/g, ' '))

/** Splits code at the end of each class, method and statement of the outermost level. */
function split(src) {
  const b = bare(src), parts = []
  for (let i = 0, start = 0, depth = 0, round = 0; i <= b.length; i++) {
    if (i === b.length) { if (b.slice(start).trim()) parts.push(src.slice(start)); break }
    const c = b[i]
    if (c === '(') round++; else if (c === ')') round--; else if (c === '{') depth++; else if (c === '}') depth--
    if (depth || round || (c !== ';' && c !== '}')) continue
    // "}" ends a block, but not "x = switch (...) { }" or "try { } catch".
    if (c === '}' && (/^\s*(;|else\b|catch\b|finally\b|\.|\))/.test(b.slice(i + 1)) || /^[^{(]*=(?!=)/.test(b.slice(start, i).replace(/@\w+(\([^)]*\))?/g, '')))) continue
    parts.push(src.slice(start, i + 1)); start = i + 1
  }
  return parts
}
const kind = (part) => {
  const b = bare(part).replace(/@\w+(\.\w+)*(\([^)]*\))?/g, '').trim(), mod = '(?:(?:public|private|protected|static|final|abstract|sealed)\\s+)*'
  if (new RegExp(`^${mod}(class|interface|record|enum)\\s+\\w`).test(b)) return 'type'
  if (new RegExp(`^${mod}(?:<[^>]+>\\s*)?[\\w.]+(?:<[\\s\\S]*?>)?(?:\\[\\])*\\s+\\w+\\s*\\([^)]*\\)\\s*(?:throws [\\w., \\n]+)?\\{`).test(b) && !/^(new|return|else|throw)\b/.test(b)) return 'member'
  return /^(public|private|protected|static)\b/.test(b) ? 'member' : 'statement'
}

/** A fixture holds what the lesson leaves out: fields and types, then "// before" and "// after" for code around its statements. */
export function javaFile(name, lesson, fixture) {
  const imports = [...fixture.matchAll(/^import .*;$/gm)].map((m) => m[0]), [members, before = '', after = ''] = fixture.replace(/^import .*;$/gm, '').split(/^\/\/ (?:before|after)$/m)
  const parts = split(lesson).map((p) => ({ p, k: kind(p) })), all = bare(lesson + fixture)
  const declared = new Set([...all.matchAll(/\b(?:class|interface|record|enum)\s+(\w+)/g)].map((m) => m[1])), own = new Set(imports.map((i) => i.match(/(\w+);$/)[1])), used = new Set(lesson.concat(fixture).match(/\b\w+\b/g))
  const auto = Object.entries(IMPORTS).filter(([n]) => used.has(n) && !declared.has(n) && !own.has(n)).map(([, f]) => `import ${f};`), fixed = Object.entries(STATIC).filter(([n]) => new RegExp(`(?<![.\\w])${n}\\(`).test(all)).map(([n, c]) => `import static ${c}.${n};`)
  const type = (p) => { const b = bare(p).replace(/@\w+(\.\w+)*(\([^)]*\))?/g, (m) => ' '.repeat(m.length)), at = b.search(/\b(?:(?:public|final|abstract)\s+)*class\b/); return at < 0 || /^[\s\S]*?\b(interface|record|enum)\b[\s\S]*?\bclass\b/.test(b.slice(0, at + 6)) || /\bstatic\b/.test(b.slice(0, at)) ? p : `${p.slice(0, at)}static ${p.slice(at)}` }
  const runs = Boolean(after.trim()) || /void check\(\)/.test(members)
  return `package lessons;\nimport java.util.*; import java.util.function.*; import java.util.stream.*;\n${[...imports, ...auto, ...fixed].join('\n')}
@SuppressWarnings("all") public class ${name} extends Shared {
static final boolean RUNS = ${runs};
${members}
${parts.filter((x) => x.k !== 'statement').map((x) => (x.k === 'type' ? type(x.p) : x.p)).join('\n')}
public void lesson() throws Exception {
${before}
${parts.filter((x) => x.k === 'statement').map((x) => x.p).join('')}
${after}
} }\n`
}
