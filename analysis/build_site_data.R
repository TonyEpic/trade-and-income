# =============================================================================
# build_site_data.R
# Builds the small JSON files the website reads, from the outputs of our
# replication (https://github.com/davidstjnvc/frankel-romer-replication).
#
# Inputs (copied from that repo after running code/00_master.R):
#   analysis/input/fr_extension.csv       country data (data/derived/)
#   analysis/input/extension_results.csv  extension regressions (output/tables/)
# Outputs:
#   data/countries.json   one row per country, used by the chart
#   data/estimates.json   OLS and IV for each chart sample, used by the chart
#   data/extension.json   all extension specifications, used by the table
#
# Run from the repository root:  Rscript analysis/build_site_data.R
# Needs: AER, sandwich, lmtest, jsonlite
# =============================================================================

suppressMessages({library(AER); library(sandwich); library(lmtest); library(jsonlite)})

d <- read.csv("analysis/input/fr_extension.csv", stringsAsFactors = FALSE)
stopifnot(nrow(d) == 150)

# --- 1. Countries -------------------------------------------------------------
countries <- data.frame(
  country     = d$country,
  iso3        = d$iso3,
  continent   = as.character(d$continent),
  trade       = d$trade,         # actual trade share, % of GDP, 1985
  geo_trade   = d$consttrade,    # trade share predicted by geography, %
  income      = d$incw,          # real GDP per worker, 1985 international $
  in98        = d$mrw98 == 1,    # in the 98-country (non-oil) sample
  outlier     = d$outlier == 1   # Luxembourg or Singapore
)
countries <- countries[order(countries$country), ]

# --- 2. OLS and IV for each sample shown in the chart -------------------------
# Same model as the paper: ln Y = a + b T + c1 ln N + c2 ln A, T instrumented
# by the constructed trade share. HC3 standard errors, as in our extension.
samples <- list(
  all   = d,
  s98   = subset(d, mrw98 == 1),
  noout = subset(d, outlier == 0)
)
pct10 <- function(b) unname(100 * (exp(0.10 * b) - 1))   # +10 points of trade -> % income
est <- lapply(names(samples), function(s) {
  x   <- samples[[s]]
  ols <- lm(ln_y ~ T_frac + ln_pop + ln_area, data = x)
  iv  <- ivreg(ln_y ~ T_frac + ln_pop + ln_area | That_frac + ln_pop + ln_area,
               data = x)
  co  <- coeftest(ols, vcov. = vcovHC(ols, type = "HC3"))["T_frac", ]
  ci  <- coeftest(iv,  vcov. = vcovHC(iv,  type = "HC3"))["T_frac", ]
  list(sample = s, n = nobs(ols),
       b_ols = unname(co[1]), se_ols = unname(co[2]),
       b_iv  = unname(ci[1]), se_iv  = unname(ci[2]),
       pct10_ols = pct10(co[1]), pct10_iv = pct10(ci[1]))
})
names(est) <- names(samples)

# Published numbers, for reference on the site
est$paper <- list(b_ols = 0.85, se_ols = 0.25, b_iv = 1.97, se_iv = 0.99)

# --- 3. Extension table --------------------------------------------------------
r <- read.csv("analysis/input/extension_results.csv", stringsAsFactors = FALSE)
spec_id <- as.integer(sub("^\\((\\d+)\\).*", "\\1", r$spec))
ar_plain <- function(lo, hi, type) {
  f <- function(v) formatC(v, format = "f", digits = 1)
  ifelse(type == "bounded", paste0("[", f(lo), ", ", f(hi), "]"),
  ifelse(type == "two rays", paste0("everything except (", f(lo), ", ", f(hi), ")"),
  ifelse(type == "whole line", "everything", "empty")))
}
ext <- data.frame(
  sample       = ifelse(r$sample == "150", "all", "s98"),
  spec         = spec_id,
  label        = sub("^\\(\\d+\\)\\s*", "", r$spec),
  latitude     = spec_id %in% c(2, 4, 7, 9),
  continents   = spec_id %in% c(3, 4, 7, 9),
  institutions = spec_id %in% c(6, 7, 9),
  drop_lux_sgp = spec_id %in% c(8, 9),
  ajr_sample   = spec_id %in% c(5, 6, 7, 9),
  n            = r$n,
  b_iv = r$b_iv, se_iv = r$se_iv_rob, p_iv = r$p_iv_rob,
  b_ols = r$b_ols, se_ols = r$se_ols_rob, p_ols = r$p_ols_rob,
  first_stage_F = r$F_rob,
  ar_lo = r$ar_lo, ar_hi = r$ar_hi, ar_type = r$ar_type,
  ar_text = ar_plain(r$ar_lo, r$ar_hi, r$ar_type),
  ar_excludes_zero = r$ar_p0 < 0.05,
  pct10_iv = pct10(r$b_iv), pct10_ols = pct10(r$b_ols)
)

# --- Write --------------------------------------------------------------------
dir.create("data", showWarnings = FALSE)
write_json(countries, "data/countries.json", digits = 6, pretty = TRUE)
write_json(est, "data/estimates.json", digits = 6, auto_unbox = TRUE, pretty = TRUE)
write_json(ext, "data/extension.json", digits = 6, pretty = TRUE)
cat("build_site_data.R: wrote data/countries.json, data/estimates.json,",
    "data/extension.json\n")
invisible(NULL)
