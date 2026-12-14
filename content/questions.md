<!--
  Exam questions (questions branch).
  Format: each question starts with "## " and its title.
  Then the question text. Then a line "### Answer" and the answer.
  The answer is hidden until the reader clicks "Show answer".
  Questions should get harder, like in the mock exam.
-->

## Question 1: Does geography really predict trade?

Frankel and Romer regress each country's actual trade share on the trade share predicted from geography alone, holding population and area fixed. The coefficient is 0.45 and the first-stage F-statistic is 13.13. What does this tell us about whether geography is a good instrument for trade?

### Answer

A country whose geography predicts a trade share that is 1 percentage point higher actually trades about 0.45 percentage points more, so geography does move trade. This checks the first IV condition, relevance. With an F-statistic of 13.13 the instrument passes the rule of thumb from class (F above 10), but only just, so it is not very strong. The regression says nothing about the second condition, exogeneity: whether geography affects income only through trade cannot be tested with a single instrument.

Note that 13.13 uses the paper's standard errors. With robust standard errors, as in our table above, the F-statistic drops to 5.0, so geography is in fact a weak instrument for trade.

## Question 2: Why is the IV estimate larger than OLS?

Reverse causality should make the OLS estimate too large, yet the IV estimate (1.97) is more than twice the OLS estimate (0.85). One explanation is measurement error in the trade share. Is this convincing, given that in our extension the IV estimate falls to 0.35, below the OLS estimate of 0.56, once distance from the equator is controlled for?

### Answer

Random measurement error in the trade share biases OLS towards zero, and IV corrects this if geography is unrelated to the error. But to shrink 1.97 to 0.85, more than half of the variation in the trade share would have to be noise (0.85 / 1.97 ≈ 0.43), which seems implausible. Our extension points to another explanation: once distance from the equator is held fixed, IV is no longer larger than OLS. This suggests that the original IV estimate was too large because geography also affects income directly, rather than OLS being too small.

## Question 3: What if geography matters for other reasons?

Countries far from the equator tend to be richer for reasons that have nothing to do with trade, such as climate, disease and institutions. Adding distance from the equator as a control lowers the IV estimate from 1.97 to 0.35. Using the consistency result for IV from class, explain this drop. (Distance from the equator raises log income by 3.60, its coefficient on the instrument, holding size fixed, is 0.20, and the first-stage coefficient is 0.45.)

### Answer

If distance from the equator is left out, it ends up in the error term, the instrument is no longer exogenous, and in large samples:

> IV estimate = true effect + (effect of distance from the equator on income) × (its coefficient on the instrument) / (first-stage coefficient)

Both terms in the numerator are positive, because countries that are well placed for trade, mostly in Europe, are far from the equator and richer for other reasons, so the IV estimate is biased upward. With the numbers: 0.35 + 3.60 × 0.20 / 0.45 = 0.35 + 1.60 ≈ 1.95, which is 1.97 up to rounding, so about 80% of the original estimate is bias. The bias is so large because the first stage is weak: dividing by a small number turns a small violation of the exclusion restriction into a big error.
