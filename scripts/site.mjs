/** Where the site is published. On GitHub this follows the name of the repository, so that a fork works too. */
const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? 'prajudarekar04/TechUnfold').split('/')
// A session or tool may still use the old name of the repository. GitHub forwards it, but Pages does not.
const name = repo === 'TechPath' ? 'TechUnfold' : repo
export const base = name.toLowerCase() === `${owner}.github.io`.toLowerCase() ? '/' : `/${name}/`
export const origin = `https://${owner.toLowerCase()}.github.io`
