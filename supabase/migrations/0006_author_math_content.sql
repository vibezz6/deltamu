-- 0006_author_math_content.sql
-- Author real lesson content + Prove-It problems for the seeded Math catalog.
--
-- Background: 0004 seeded 13 published lessons with PLACEHOLDER bodies
-- (content = a single "idea" block) and placeholder problems (2 multiple_choice
-- + 1 numeric each). The deep-work player ran only for ~3 bundled sample
-- lessons; the rest showed "Coming soon".
--
-- This migration:
--   1) Writes real `content` jsonb (hook, concept, workedExamples, tryIt,
--      practice, pitfalls, reflectPrompt) for the 10 lessons that are NOT
--      bundled, so `dbLessonToPureLesson` (src/features/stem/dbLesson.ts) can
--      run the full 7-step player for them.
--   2) Rewrites EVERY lesson's 3 problems into real multiple-choice Prove-It
--      questions (the old trailing `numeric` row becomes multiple_choice too).
--      Keeping all problems multiple-choice and in sort_order means the player's
--      quiz index lines up 1:1 with the persistence layer's
--      proveItIndex -> orderedProblemIds[index] mapping, so a missed Prove-It
--      schedules the right `problems` row for spaced repetition and the /review
--      drill shows real question text.
--
-- The 3 bundled slugs (integers-absolute-value, fraction-operations,
-- percents-ratios) keep rendering from bundled content (offline-safe); their DB
-- problems are aligned here to the bundled quizzes purely so SRS/review are
-- coherent. No schema changes; idempotent (re-running sets the same values).

-- ===========================================================================
-- 1) Lesson content (the 10 non-bundled lessons)
-- ===========================================================================

update public.lessons set updated_at = now(), content = $json$
{
  "hook": "Temperatures below zero, elevations below sea level, money owed - negatives are everywhere. The number line turns 'which is bigger?' into 'which is further right?'",
  "concept": "Negative numbers sit to the left of zero on the number line; the further left, the smaller the value. To compare, the number further right is greater. Adding moves you right, subtracting moves you left - so adding a negative moves left and subtracting a negative moves right.",
  "workedExamples": [
    {"problem": "Which is greater: -7 or -3?", "solution": "-3", "explanation": "-3 sits to the right of -7 on the number line, so it is greater. With negatives, the value closer to zero is the larger one."},
    {"problem": "Order from least to greatest: 2, -5, 0, -1", "solution": "-5, -1, 0, 2", "explanation": "Read left to right on the number line: -5 is furthest left (smallest), then -1, then 0, then 2."},
    {"problem": "Compute -2 - 5", "solution": "-7", "explanation": "Start at -2 and move 5 to the left (subtracting): -2 lands on -7."}
  ],
  "tryIt": [
    {"prompt": "Place -4, 1, and -1 on a number line, then list them from least to greatest.", "solution": "-4, -1, 1", "explanation": "Furthest left comes first: -4, then -1, then 1."},
    {"prompt": "Which is colder: -8 degrees or -2 degrees? Explain with the number line.", "solution": "-8 degrees is colder.", "explanation": "-8 is further left than -2, so it is the smaller (colder) value."}
  ],
  "practice": [
    {"prompt": "Fill in < or >: -6 ___ -9", "solution": "-6 > -9", "explanation": "-6 is to the right of -9, so it is greater."},
    {"prompt": "Compute: -3 + 8", "solution": "5", "explanation": "Start at -3, move 8 right: you land on 5."},
    {"prompt": "Compute: 4 - 9", "solution": "-5", "explanation": "Start at 4, move 9 left: you land on -5."},
    {"prompt": "Order from greatest to least: -2, -10, 3, 0", "solution": "3, 0, -2, -10", "explanation": "Read right to left on the number line."}
  ],
  "pitfalls": [
    "Thinking -9 is greater than -6 because 9 > 6 - with negatives it is the reverse.",
    "Forgetting that subtracting moves you left, not right.",
    "Confusing 'closer to zero' with 'smaller' for negatives (closer to zero means larger)."
  ],
  "reflectPrompt": "In your own words, why is -3 greater than -7? Describe a real situation (temperature, money) where this ordering matters."
}
$json$::jsonb where slug = 'number-line-negatives';

update public.lessons set updated_at = now(), content = $json$
{
  "hook": "Factors and multiples are the building blocks behind simplifying fractions, finding common denominators, and spotting patterns in numbers.",
  "concept": "A factor divides a number evenly (12 = 1x12 = 2x6 = 3x4, so its factors are 1, 2, 3, 4, 6, 12). A multiple is what you get multiplying by whole numbers (multiples of 6: 6, 12, 18, ...). The GCF is the largest shared factor; the LCM is the smallest shared multiple. Quick divisibility checks: by 2 if even, by 3 if the digit sum is divisible by 3, by 5 if it ends in 0 or 5.",
  "workedExamples": [
    {"problem": "List all factors of 12.", "solution": "1, 2, 3, 4, 6, 12", "explanation": "Pair them up: 1x12, 2x6, 3x4. Every divisor shows up in a pair."},
    {"problem": "Find the GCF of 18 and 24.", "solution": "6", "explanation": "Factors of 18: 1,2,3,6,9,18. Factors of 24: 1,2,3,4,6,8,12,24. The largest shared factor is 6."},
    {"problem": "Find the LCM of 4 and 6.", "solution": "12", "explanation": "Multiples of 4: 4,8,12,... Multiples of 6: 6,12,... The smallest shared multiple is 12."}
  ],
  "tryIt": [
    {"prompt": "Is 234 divisible by 3? Use the digit-sum rule.", "solution": "Yes.", "explanation": "2 + 3 + 4 = 9, and 9 is divisible by 3, so 234 is too."},
    {"prompt": "List the first four multiples of 7.", "solution": "7, 14, 21, 28", "explanation": "Multiply 7 by 1, 2, 3, and 4."}
  ],
  "practice": [
    {"prompt": "List all factors of 20.", "solution": "1, 2, 4, 5, 10, 20", "explanation": "Pairs: 1x20, 2x10, 4x5."},
    {"prompt": "Find the GCF of 16 and 28.", "solution": "4", "explanation": "Shared factors are 1, 2, 4; the largest is 4."},
    {"prompt": "Find the LCM of 3 and 5.", "solution": "15", "explanation": "The first multiple 3 and 5 share is 15."},
    {"prompt": "Is 91 prime? If not, give a factor.", "solution": "Not prime; 91 = 7 x 13.", "explanation": "Because 7 x 13 = 91, it has factors other than 1 and itself."}
  ],
  "pitfalls": [
    "Confusing factors (numbers that divide in) with multiples (numbers you multiply out to).",
    "Forgetting that 1 and the number itself are always factors.",
    "Stopping the divisibility-by-3 check before adding up all the digits."
  ],
  "reflectPrompt": "Explain the difference between a factor and a multiple using the number 12. Where might you use GCF or LCM in everyday life?"
}
$json$::jsonb where slug = 'factors-multiples';

update public.lessons set updated_at = now(), content = $json$
{
  "hook": "Fractions are how we talk about parts of a whole - half a pizza, three-quarters of an hour. Get the basics solid and every later operation gets easier.",
  "concept": "A fraction a/b means a parts out of b equal parts: b (the denominator) is how many equal pieces the whole is cut into, and a (the numerator) is how many you take. Equivalent fractions name the same amount (1/2 = 2/4 = 3/6) - multiply or divide the top and bottom by the SAME number. Simplify by dividing both by their GCF. To compare, give them a common denominator.",
  "workedExamples": [
    {"problem": "Simplify 8/12.", "solution": "2/3", "explanation": "The GCF of 8 and 12 is 4. Divide both: 8/4 = 2 and 12/4 = 3."},
    {"problem": "Write a fraction equivalent to 3/4 with denominator 12.", "solution": "9/12", "explanation": "4 x 3 = 12, so multiply top and bottom by 3: 3 x 3 = 9."},
    {"problem": "Which is larger, 2/3 or 3/5?", "solution": "2/3", "explanation": "Common denominator 15: 2/3 = 10/15 and 3/5 = 9/15. Since 10/15 > 9/15, 2/3 is larger."}
  ],
  "tryIt": [
    {"prompt": "Simplify 10/15 to lowest terms.", "solution": "2/3", "explanation": "The GCF is 5: 10/5 = 2 and 15/5 = 3."},
    {"prompt": "Is 4/6 equivalent to 6/9? Show why.", "solution": "Yes - both equal 2/3.", "explanation": "4/6 divided by 2/2 is 2/3; 6/9 divided by 3/3 is 2/3."}
  ],
  "practice": [
    {"prompt": "Simplify 9/24.", "solution": "3/8", "explanation": "GCF 3: 9/3 = 3 and 24/3 = 8."},
    {"prompt": "Fill in: 2/5 = ?/20", "solution": "8/20", "explanation": "5 x 4 = 20, so 2 x 4 = 8."},
    {"prompt": "Which is larger, 5/8 or 1/2?", "solution": "5/8", "explanation": "1/2 = 4/8, and 5/8 > 4/8."},
    {"prompt": "Simplify 15/25.", "solution": "3/5", "explanation": "GCF 5: 15/5 = 3 and 25/5 = 5."}
  ],
  "pitfalls": [
    "Adding to make equivalents instead of multiplying or dividing top and bottom by the same number.",
    "Comparing numerators only and ignoring different denominators.",
    "Forgetting to divide by the GCF, leaving a fraction that is not fully simplified."
  ],
  "reflectPrompt": "Why does multiplying the top and bottom of a fraction by the same number leave its value unchanged? Use a picture or a real example."
}
$json$::jsonb where slug = 'fractions-basics';

update public.lessons set updated_at = now(), content = $json$
{
  "hook": "Prices, measurements, and averages all live in decimals. Rounding well keeps answers honest and easy to read.",
  "concept": "Each place to the right of the decimal point is a tenth, then a hundredth, then a thousandth. To round to a place, look only at the single digit just to its right: 5 or more rounds up, 4 or less leaves it. To compare decimals, line up the points and compare place by place from the left.",
  "workedExamples": [
    {"problem": "Round 3.476 to the nearest hundredth.", "solution": "3.48", "explanation": "The hundredths digit is 7; the digit to its right is 6, which is 5 or more, so round up to 3.48."},
    {"problem": "Round 12.49 to the nearest whole number.", "solution": "12", "explanation": "The tenths digit is 4, which is less than 5, so the whole part stays 12."},
    {"problem": "Which is larger, 0.7 or 0.68?", "solution": "0.7", "explanation": "Write 0.7 as 0.70 and compare hundredths: 70 > 68, so 0.7 is larger."}
  ],
  "tryIt": [
    {"prompt": "Round 5.952 to the nearest tenth.", "solution": "6.0", "explanation": "The tenths digit is 9; the next digit 5 rounds it up, and the 9 carries: 5.9 becomes 6.0."},
    {"prompt": "Order 0.5, 0.45, 0.405 from least to greatest.", "solution": "0.405, 0.45, 0.5", "explanation": "Line them up as 0.500, 0.450, 0.405 and compare place by place."}
  ],
  "practice": [
    {"prompt": "Round 8.236 to the nearest hundredth.", "solution": "8.24", "explanation": "The next digit, 6, is 5 or more, so the hundredths 3 rounds up to 4."},
    {"prompt": "Round 0.0721 to the nearest thousandth.", "solution": "0.072", "explanation": "The next digit, 1, is less than 5, so it stays 0.072."},
    {"prompt": "Which is larger, 0.305 or 0.31?", "solution": "0.31", "explanation": "Compare 0.310 with 0.305: 310 > 305."},
    {"prompt": "Round 149.7 to the nearest whole number.", "solution": "150", "explanation": "The tenths digit 7 is 5 or more, so 149 rounds up to 150."}
  ],
  "pitfalls": [
    "Rounding digit by digit from the right instead of looking only at the one digit to the right of your target place.",
    "Judging size by how many digits a decimal has instead of by place value.",
    "Forgetting that rounding up a 9 carries (5.96 rounds to 6.0)."
  ],
  "reflectPrompt": "Describe a situation where rounding a price or measurement the wrong way would cause a real problem."
}
$json$::jsonb where slug = 'decimals-rounding';

update public.lessons set updated_at = now(), content = $json$
{
  "hook": "Without an agreed order, '2 + 3 x 4' could be 20 or 14. PEMDAS is the shared rulebook so everyone lands on the same answer.",
  "concept": "Evaluate in this order: Parentheses, then Exponents, then Multiplication and Division, then Addition and Subtraction. Multiplication and division share one rank - do whichever comes first reading left to right - and so do addition and subtraction.",
  "workedExamples": [
    {"problem": "Evaluate 2 + 3 x 4.", "solution": "14", "explanation": "Multiplication before addition: 3 x 4 = 12, then 2 + 12 = 14."},
    {"problem": "Evaluate (6 - 2)^2 / 8.", "solution": "2", "explanation": "Parentheses first: 6 - 2 = 4. Exponent: 4^2 = 16. Divide: 16 / 8 = 2."},
    {"problem": "Evaluate 12 / 3 x 2.", "solution": "8", "explanation": "Division and multiplication share a rank, so go left to right: 12 / 3 = 4, then 4 x 2 = 8 (not 12 / 6)."}
  ],
  "tryIt": [
    {"prompt": "Evaluate 5 + 2 x (8 - 3).", "solution": "15", "explanation": "Parentheses: 8 - 3 = 5. Then 2 x 5 = 10, and 5 + 10 = 15."},
    {"prompt": "Evaluate 20 - 6 / 2.", "solution": "17", "explanation": "Division first: 6 / 2 = 3. Then 20 - 3 = 17."}
  ],
  "practice": [
    {"prompt": "Evaluate 4 x 3 + 2 x 5.", "solution": "22", "explanation": "12 + 10 = 22."},
    {"prompt": "Evaluate (10 - 4) / 3 + 7.", "solution": "9", "explanation": "6 / 3 = 2, then 2 + 7 = 9."},
    {"prompt": "Evaluate 2^3 + 6 / 2.", "solution": "11", "explanation": "8 + 3 = 11."},
    {"prompt": "Evaluate 18 / (3 + 6) x 2.", "solution": "4", "explanation": "Parentheses give 9; 18 / 9 = 2; 2 x 2 = 4."}
  ],
  "pitfalls": [
    "Doing all multiplication before all division - they share a rank, so work left to right.",
    "Skipping parentheses or exponents and just going left to right.",
    "Treating addition as higher priority than subtraction."
  ],
  "reflectPrompt": "Explain why 12 / 3 x 2 equals 8, not 2. What rule keeps the answer from being ambiguous?"
}
$json$::jsonb where slug = 'order-of-operations';

update public.lessons set updated_at = now(), content = $json$
{
  "hook": "Exponents are shorthand for repeated multiplication - they power everything from area to compound interest to computer storage.",
  "concept": "An exponent counts repeated multiplication: 2^4 = 2 x 2 x 2 x 2 = 16. Same-base rules: multiply by adding exponents (a^m x a^n = a^(m+n)), divide by subtracting them, and raise a power to a power by multiplying them. Any nonzero base to the 0 power is 1. An exponent only touches what it sits on: -3^2 = -(3 x 3) = -9, but (-3)^2 = 9.",
  "workedExamples": [
    {"problem": "Evaluate 3^4.", "solution": "81", "explanation": "3 x 3 x 3 x 3 = 9 x 9 = 81."},
    {"problem": "Simplify 2^3 x 2^2.", "solution": "2^5 = 32", "explanation": "Same base, so add the exponents: 3 + 2 = 5, and 2^5 = 32."},
    {"problem": "Write (5^2)^3 as a single power of 5.", "solution": "5^6", "explanation": "A power raised to a power multiplies exponents: 2 x 3 = 6."}
  ],
  "tryIt": [
    {"prompt": "Evaluate 10^3.", "solution": "1000", "explanation": "10 x 10 x 10 = 1000."},
    {"prompt": "Simplify 7^5 / 7^2 as a power of 7.", "solution": "7^3", "explanation": "Dividing same-base powers subtracts exponents: 5 - 2 = 3."}
  ],
  "practice": [
    {"prompt": "Evaluate 2^5.", "solution": "32", "explanation": "2 x 2 x 2 x 2 x 2 = 32."},
    {"prompt": "Simplify 4^2 x 4^3 as a power of 4.", "solution": "4^5", "explanation": "Add exponents: 2 + 3 = 5."},
    {"prompt": "Evaluate (-2)^4.", "solution": "16", "explanation": "A negative raised to an even power is positive: 16."},
    {"prompt": "What is 9^0?", "solution": "1", "explanation": "Any nonzero base to the 0 power equals 1."}
  ],
  "pitfalls": [
    "Multiplying the base by the exponent - 2^4 is 16, not 8.",
    "Confusing -3^2 (which is -9) with (-3)^2 (which is 9).",
    "Multiplying exponents when same-base powers are multiplied - you should ADD them."
  ],
  "reflectPrompt": "Explain in your own words why 2^3 x 2^2 = 2^5. Why do the exponents add rather than multiply?"
}
$json$::jsonb where slug = 'exponents-powers';

update public.lessons set updated_at = now(), content = $json$
{
  "hook": "Variables let one expression describe many situations at once - the leap from arithmetic into algebra.",
  "concept": "A variable is a letter standing in for a number. A term is a number, a variable, or their product (like 3x, -5, or y), and a coefficient is the number multiplying a variable. 'Like terms' share the same variable part and can be combined: 3x + 5x = 8x. To evaluate, substitute the value and simplify. In words, 'product' means multiply and 'sum' means add.",
  "workedExamples": [
    {"problem": "Evaluate 3x + 4 when x = 5.", "solution": "19", "explanation": "Substitute: 3(5) + 4 = 15 + 4 = 19."},
    {"problem": "Simplify 4a + 2 + 3a.", "solution": "7a + 2", "explanation": "Combine the like terms 4a and 3a into 7a; the constant 2 stays."},
    {"problem": "Write 'five more than twice n' as an expression.", "solution": "2n + 5", "explanation": "Twice n is 2n, and 'five more' means add 5."}
  ],
  "tryIt": [
    {"prompt": "Evaluate 2y - 7 when y = 10.", "solution": "13", "explanation": "2(10) - 7 = 20 - 7 = 13."},
    {"prompt": "Simplify 5x - 2x + 3.", "solution": "3x + 3", "explanation": "5x - 2x = 3x; the +3 stays."}
  ],
  "practice": [
    {"prompt": "Evaluate 4n + 1 when n = 6.", "solution": "25", "explanation": "4(6) + 1 = 25."},
    {"prompt": "Simplify 6b + 4 - 2b.", "solution": "4b + 4", "explanation": "6b - 2b = 4b; the +4 stays."},
    {"prompt": "Write 'the product of 7 and k, decreased by 3'.", "solution": "7k - 3", "explanation": "The product is 7k; 'decreased by 3' means subtract 3."},
    {"prompt": "Evaluate 3(x + 2) when x = 4.", "solution": "18", "explanation": "3(4 + 2) = 3(6) = 18."}
  ],
  "pitfalls": [
    "Combining unlike terms - 3x + 2 is not 5x.",
    "Forgetting the coefficient on a lone variable - x means 1x.",
    "Reversing the order when translating words - 'five less than x' is x - 5, not 5 - x."
  ],
  "reflectPrompt": "In your own words, what does a variable represent? Give a real situation you could describe with the expression 2n + 5."
}
$json$::jsonb where slug = 'expressions-variables';

update public.lessons set updated_at = now(), content = $json$
{
  "hook": "Solving equations is how you find the unknown - the core move of algebra, from budgets to physics.",
  "concept": "An equation says two things are equal. Solve it by isolating the variable while doing the SAME operation to both sides so the balance holds. Undo operations with their inverse: add undoes subtract, multiply undoes divide. Always check by substituting your answer back in.",
  "workedExamples": [
    {"problem": "Solve x + 7 = 12.", "solution": "x = 5", "explanation": "Subtract 7 from both sides: x = 12 - 7 = 5."},
    {"problem": "Solve 3x = 21.", "solution": "x = 7", "explanation": "Divide both sides by 3: x = 21 / 3 = 7."},
    {"problem": "Solve 2x + 1 = 9.", "solution": "x = 4", "explanation": "Subtract 1 from both sides: 2x = 8. Then divide by 2: x = 4."}
  ],
  "tryIt": [
    {"prompt": "Solve x - 4 = 10.", "solution": "x = 14", "explanation": "Add 4 to both sides: x = 14."},
    {"prompt": "Solve 5x = 35.", "solution": "x = 7", "explanation": "Divide both sides by 5: x = 7."}
  ],
  "practice": [
    {"prompt": "Solve x + 9 = 15.", "solution": "x = 6", "explanation": "Subtract 9 from both sides: x = 6."},
    {"prompt": "Solve 4x = 28.", "solution": "x = 7", "explanation": "Divide both sides by 4: x = 7."},
    {"prompt": "Solve 3x - 5 = 16.", "solution": "x = 7", "explanation": "Add 5: 3x = 21. Divide by 3: x = 7."},
    {"prompt": "Solve x / 2 = 6.", "solution": "x = 12", "explanation": "Multiply both sides by 2: x = 12."}
  ],
  "pitfalls": [
    "Doing an operation to only one side, which breaks the balance.",
    "Using the same operation instead of its inverse - to undo +7 you subtract 7.",
    "On 2x + 1 = 9, dividing before you subtract the 1."
  ],
  "reflectPrompt": "Explain why you must do the same thing to both sides of an equation. What does it mean for an equation to stay balanced?"
}
$json$::jsonb where slug = 'solving-equations';

update public.lessons set updated_at = now(), content = $json$
{
  "hook": "Perimeter buys the fence; area buys the paint. Knowing which is which saves money and mistakes.",
  "concept": "Perimeter is the distance around a shape - add up all the side lengths. Area is the surface it covers, measured in square units. For a rectangle, perimeter = 2 x (length + width) and area = length x width. For a square of side s, perimeter = 4s and area = s x s. For a triangle, area = 1/2 x base x height.",
  "workedExamples": [
    {"problem": "A rectangle is 8 by 3. Find its perimeter and area.", "solution": "Perimeter 22, Area 24", "explanation": "Perimeter = 2 x (8 + 3) = 22. Area = 8 x 3 = 24 square units."},
    {"problem": "Find the area of a triangle with base 10 and height 6.", "solution": "30", "explanation": "Area = 1/2 x 10 x 6 = 30 square units."},
    {"problem": "A square has side 5. Find its perimeter and area.", "solution": "Perimeter 20, Area 25", "explanation": "Perimeter = 4 x 5 = 20. Area = 5 x 5 = 25 square units."}
  ],
  "tryIt": [
    {"prompt": "A rectangle is 7 by 4. Find its area.", "solution": "28", "explanation": "7 x 4 = 28 square units."},
    {"prompt": "Find the perimeter of a square with side 9.", "solution": "36", "explanation": "4 x 9 = 36."}
  ],
  "practice": [
    {"prompt": "A rectangle is 12 by 5. Find its perimeter.", "solution": "34", "explanation": "2 x (12 + 5) = 34."},
    {"prompt": "A triangle has base 8 and height 3. Find its area.", "solution": "12", "explanation": "1/2 x 8 x 3 = 12."},
    {"prompt": "A square has side 6. Find its area.", "solution": "36", "explanation": "6 x 6 = 36 square units."},
    {"prompt": "A rectangle has area 20 and width 4. Find its length.", "solution": "5", "explanation": "Length = area / width = 20 / 4 = 5."}
  ],
  "pitfalls": [
    "Mixing up perimeter (distance around) with area (surface covered).",
    "Forgetting the 1/2 in the triangle area formula.",
    "Reporting area in plain units instead of square units."
  ],
  "reflectPrompt": "Describe a real task that needs perimeter and one that needs area. Why would using the wrong one cost you?"
}
$json$::jsonb where slug = 'perimeter-area';

update public.lessons set updated_at = now(), content = $json$
{
  "hook": "From ramps to rooftops to road signs, angles describe how lines meet - and a few simple sums unlock most of them.",
  "concept": "Angles are measured in degrees: a right angle is 90 and a straight angle is 180. Complementary angles add to 90; supplementary angles add to 180. Angles on a straight line sum to 180, and angles all the way around a point sum to 360. When two lines cross, the opposite (vertical) angles are equal.",
  "workedExamples": [
    {"problem": "Two angles are complementary. One is 35 degrees. Find the other.", "solution": "55 degrees", "explanation": "Complementary angles add to 90, so 90 - 35 = 55."},
    {"problem": "Angle A and 120 degrees are supplementary. Find A.", "solution": "60 degrees", "explanation": "Supplementary angles add to 180, so 180 - 120 = 60."},
    {"problem": "Two lines cross and one angle is 70 degrees. Find the angle opposite it.", "solution": "70 degrees", "explanation": "Vertical (opposite) angles are equal, so it is also 70."}
  ],
  "tryIt": [
    {"prompt": "An angle measures 48 degrees. What is its complement?", "solution": "42 degrees", "explanation": "90 - 48 = 42."},
    {"prompt": "Two angles sit on a straight line and one is 110 degrees. Find the other.", "solution": "70 degrees", "explanation": "Angles on a line sum to 180, so 180 - 110 = 70."}
  ],
  "practice": [
    {"prompt": "Find the supplement of 75 degrees.", "solution": "105 degrees", "explanation": "180 - 75 = 105."},
    {"prompt": "Find the complement of 12 degrees.", "solution": "78 degrees", "explanation": "90 - 12 = 78."},
    {"prompt": "Three angles around a point are 120, 150, and x degrees. Find x.", "solution": "90 degrees", "explanation": "Angles around a point sum to 360: 360 - 120 - 150 = 90."},
    {"prompt": "Two lines cross and one angle is 35 degrees. Find the angle next to it on the line.", "solution": "145 degrees", "explanation": "They are supplementary: 180 - 35 = 145."}
  ],
  "pitfalls": [
    "Swapping complementary (adds to 90) and supplementary (adds to 180).",
    "Assuming neighbouring angles are equal - it is the opposite (vertical) pair that is equal.",
    "Forgetting that angles around a point sum to 360, not 180."
  ],
  "reflectPrompt": "Explain the difference between complementary and supplementary angles, and share a trick for remembering which is which."
}
$json$::jsonb where slug = 'angles-lines';

-- ===========================================================================
-- 2) Problems -> real multiple-choice Prove-It questions (ALL 13 lessons).
--    sort_order 1..3 must stay all-multiple_choice so quiz index == problem
--    index for the SRS mapping in persistence.ts.
-- ===========================================================================

-- helper note: each block sets one problem by (lesson slug, sort_order).

-- number-line-negatives -----------------------------------------------------
update public.problems p set kind='multiple_choice',
  prompt=$$Which number is the greatest?$$,
  choices=$$["-12","-3","-7","-20"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$The greatest value sits furthest right on the number line; -3 is closest to zero.$$
from public.lessons l where p.lesson_id=l.id and l.slug='number-line-negatives' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$Compute: -5 + 9$$,
  choices=$$["-14","4","14","-4"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Start at -5 and move 9 to the right: you land on 4.$$
from public.lessons l where p.lesson_id=l.id and l.slug='number-line-negatives' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$Which ordering goes from least to greatest?$$,
  choices=$$["-4, -1, 0, 2","0, -1, -4, 2","-1, -4, 0, 2","2, 0, -1, -4"]$$::jsonb, answer=$${"correct_index":0}$$::jsonb,
  explanation=$$Least is furthest left on the line: -4, then -1, then 0, then 2.$$
from public.lessons l where p.lesson_id=l.id and l.slug='number-line-negatives' and p.sort_order=3;

-- factors-multiples ----------------------------------------------------------
update public.problems p set kind='multiple_choice',
  prompt=$$Which of these is a factor of 24?$$,
  choices=$$["5","7","8","9"]$$::jsonb, answer=$${"correct_index":2}$$::jsonb,
  explanation=$$24 / 8 = 3 with no remainder, so 8 is a factor of 24.$$
from public.lessons l where p.lesson_id=l.id and l.slug='factors-multiples' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$What is the GCF of 12 and 30?$$,
  choices=$$["2","3","6","12"]$$::jsonb, answer=$${"correct_index":2}$$::jsonb,
  explanation=$$Shared factors are 1, 2, 3, 6; the greatest is 6.$$
from public.lessons l where p.lesson_id=l.id and l.slug='factors-multiples' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$What is the LCM of 6 and 8?$$,
  choices=$$["12","24","48","16"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Multiples of 6: 6,12,18,24; of 8: 8,16,24. The smallest they share is 24.$$
from public.lessons l where p.lesson_id=l.id and l.slug='factors-multiples' and p.sort_order=3;

-- fractions-basics -----------------------------------------------------------
update public.problems p set kind='multiple_choice',
  prompt=$$Simplify 6/9.$$,
  choices=$$["2/3","3/4","1/2","3/6"]$$::jsonb, answer=$${"correct_index":0}$$::jsonb,
  explanation=$$GCF 3: 6/3 = 2 and 9/3 = 3, so 6/9 = 2/3.$$
from public.lessons l where p.lesson_id=l.id and l.slug='fractions-basics' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$Which fraction is equal to 1/2?$$,
  choices=$$["3/5","4/8","2/5","5/9"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$4/8 simplifies to 1/2 (divide both by 4).$$
from public.lessons l where p.lesson_id=l.id and l.slug='fractions-basics' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$Which fraction is the largest?$$,
  choices=$$["3/4","2/3","5/8","1/2"]$$::jsonb, answer=$${"correct_index":0}$$::jsonb,
  explanation=$$Common denominator 24: 3/4 = 18/24, 2/3 = 16/24, 5/8 = 15/24, 1/2 = 12/24. Largest is 3/4.$$
from public.lessons l where p.lesson_id=l.id and l.slug='fractions-basics' and p.sort_order=3;

-- decimals-rounding ----------------------------------------------------------
update public.problems p set kind='multiple_choice',
  prompt=$$Round 4.567 to the nearest tenth.$$,
  choices=$$["4.5","4.6","4.57","5.0"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$The digit after the tenths place is 6 (5 or more), so 4.5 rounds up to 4.6.$$
from public.lessons l where p.lesson_id=l.id and l.slug='decimals-rounding' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$Which decimal is the greatest?$$,
  choices=$$["0.6","0.59","0.605","0.561"]$$::jsonb, answer=$${"correct_index":2}$$::jsonb,
  explanation=$$Compare as 0.600, 0.590, 0.605, 0.561 - the greatest is 0.605.$$
from public.lessons l where p.lesson_id=l.id and l.slug='decimals-rounding' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$Round 29.96 to the nearest tenth.$$,
  choices=$$["29.9","30.0","29.96","30.1"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$The next digit 6 rounds the tenths up; 29.9 becomes 30.0 as the 9 carries.$$
from public.lessons l where p.lesson_id=l.id and l.slug='decimals-rounding' and p.sort_order=3;

-- order-of-operations --------------------------------------------------------
update public.problems p set kind='multiple_choice',
  prompt=$$Evaluate 3 + 4 x 2.$$,
  choices=$$["14","11","10","24"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Multiply first: 4 x 2 = 8, then 3 + 8 = 11.$$
from public.lessons l where p.lesson_id=l.id and l.slug='order-of-operations' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$Evaluate (5 + 3) x 2^2.$$,
  choices=$$["32","26","64","20"]$$::jsonb, answer=$${"correct_index":0}$$::jsonb,
  explanation=$$Parentheses give 8; 2^2 = 4; then 8 x 4 = 32.$$
from public.lessons l where p.lesson_id=l.id and l.slug='order-of-operations' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$Evaluate 16 / 4 / 2.$$,
  choices=$$["2","8","32","1"]$$::jsonb, answer=$${"correct_index":0}$$::jsonb,
  explanation=$$Equal rank, so left to right: 16 / 4 = 4, then 4 / 2 = 2.$$
from public.lessons l where p.lesson_id=l.id and l.slug='order-of-operations' and p.sort_order=3;

-- exponents-powers -----------------------------------------------------------
update public.problems p set kind='multiple_choice',
  prompt=$$Evaluate 2^6.$$,
  choices=$$["12","32","64","128"]$$::jsonb, answer=$${"correct_index":2}$$::jsonb,
  explanation=$$2 multiplied by itself 6 times is 64.$$
from public.lessons l where p.lesson_id=l.id and l.slug='exponents-powers' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$Simplify 3^2 x 3^4 as a single power of 3.$$,
  choices=$$["3^6","3^8","9^6","3^2"]$$::jsonb, answer=$${"correct_index":0}$$::jsonb,
  explanation=$$Same base, so add exponents: 2 + 4 = 6, giving 3^6.$$
from public.lessons l where p.lesson_id=l.id and l.slug='exponents-powers' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$Evaluate (-2)^3.$$,
  choices=$$["8","-8","6","-6"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$A negative raised to an odd power stays negative: (-2)(-2)(-2) = -8.$$
from public.lessons l where p.lesson_id=l.id and l.slug='exponents-powers' and p.sort_order=3;

-- expressions-variables ------------------------------------------------------
update public.problems p set kind='multiple_choice',
  prompt=$$Evaluate 3x - 2 when x = 4.$$,
  choices=$$["10","14","6","12"]$$::jsonb, answer=$${"correct_index":0}$$::jsonb,
  explanation=$$Substitute: 3(4) - 2 = 12 - 2 = 10.$$
from public.lessons l where p.lesson_id=l.id and l.slug='expressions-variables' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$Simplify 7a + 3a - 5.$$,
  choices=$$["10a - 5","5a","10a","4a - 5"]$$::jsonb, answer=$${"correct_index":0}$$::jsonb,
  explanation=$$Combine like terms: 7a + 3a = 10a; the -5 stays, giving 10a - 5.$$
from public.lessons l where p.lesson_id=l.id and l.slug='expressions-variables' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$Which expression means 'three less than twice x'?$$,
  choices=$$["3 - 2x","2x - 3","2(x - 3)","2x + 3"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Twice x is 2x, and 'three less' subtracts 3: 2x - 3.$$
from public.lessons l where p.lesson_id=l.id and l.slug='expressions-variables' and p.sort_order=3;

-- solving-equations ----------------------------------------------------------
update public.problems p set kind='multiple_choice',
  prompt=$$Solve x + 6 = 10.$$,
  choices=$$["x = 4","x = 16","x = 6","x = 60"]$$::jsonb, answer=$${"correct_index":0}$$::jsonb,
  explanation=$$Subtract 6 from both sides: x = 4.$$
from public.lessons l where p.lesson_id=l.id and l.slug='solving-equations' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$Solve 6x = 42.$$,
  choices=$$["x = 6","x = 7","x = 8","x = 36"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Divide both sides by 6: x = 7.$$
from public.lessons l where p.lesson_id=l.id and l.slug='solving-equations' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$Solve 2x - 3 = 11.$$,
  choices=$$["x = 4","x = 7","x = 8","x = 14"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Add 3: 2x = 14. Divide by 2: x = 7.$$
from public.lessons l where p.lesson_id=l.id and l.slug='solving-equations' and p.sort_order=3;

-- perimeter-area -------------------------------------------------------------
update public.problems p set kind='multiple_choice',
  prompt=$$A rectangle is 6 by 4. What is its area?$$,
  choices=$$["10","20","24","48"]$$::jsonb, answer=$${"correct_index":2}$$::jsonb,
  explanation=$$Area = length x width = 6 x 4 = 24 square units.$$
from public.lessons l where p.lesson_id=l.id and l.slug='perimeter-area' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$A square has side 7. What is its perimeter?$$,
  choices=$$["14","28","49","21"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Perimeter = 4 x side = 4 x 7 = 28.$$
from public.lessons l where p.lesson_id=l.id and l.slug='perimeter-area' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$A triangle has base 12 and height 5. What is its area?$$,
  choices=$$["60","30","17","17.5"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Area = 1/2 x base x height = 1/2 x 12 x 5 = 30 square units.$$
from public.lessons l where p.lesson_id=l.id and l.slug='perimeter-area' and p.sort_order=3;

-- angles-lines ---------------------------------------------------------------
update public.problems p set kind='multiple_choice',
  prompt=$$What is the complement of 30 degrees?$$,
  choices=$$["60 degrees","150 degrees","70 degrees","330 degrees"]$$::jsonb, answer=$${"correct_index":0}$$::jsonb,
  explanation=$$Complementary angles add to 90: 90 - 30 = 60.$$
from public.lessons l where p.lesson_id=l.id and l.slug='angles-lines' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$What is the supplement of 95 degrees?$$,
  choices=$$["5 degrees","85 degrees","95 degrees","185 degrees"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Supplementary angles add to 180: 180 - 95 = 85.$$
from public.lessons l where p.lesson_id=l.id and l.slug='angles-lines' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$Two lines intersect and one angle is 65 degrees. What is the angle opposite it?$$,
  choices=$$["25 degrees","115 degrees","65 degrees","130 degrees"]$$::jsonb, answer=$${"correct_index":2}$$::jsonb,
  explanation=$$Vertical (opposite) angles are equal, so it is also 65 degrees.$$
from public.lessons l where p.lesson_id=l.id and l.slug='angles-lines' and p.sort_order=3;

-- ---------------------------------------------------------------------------
-- Bundled-slug lessons: align DB problems to the bundled quizzes so a missed
-- Prove-It (proveItIndex -> ordered problem) shows real text in /review.
-- (These lessons still render from bundled content in the player.)
-- ---------------------------------------------------------------------------

-- integers-absolute-value (bundled quiz has 2 items; 3rd is a coherent extra)
update public.problems p set kind='multiple_choice',
  prompt=$$| -9 | equals?$$,
  choices=$$["-9","9","0","18"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Absolute value is distance from zero, so | -9 | = 9.$$
from public.lessons l where p.lesson_id=l.id and l.slug='integers-absolute-value' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$-4 + 6 - (-2) = ?$$,
  choices=$$["0","4","8","-8"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$-4 + 6 = 2, and subtracting -2 adds 2, giving 4.$$
from public.lessons l where p.lesson_id=l.id and l.slug='integers-absolute-value' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$Evaluate -3 x (4 - 7).$$,
  choices=$$["-9","9","21","-21"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Parentheses first: 4 - 7 = -3. Then -3 x -3 = 9.$$
from public.lessons l where p.lesson_id=l.id and l.slug='integers-absolute-value' and p.sort_order=3;

-- fraction-operations (bundled quiz has 3 items; align all three)
update public.problems p set kind='multiple_choice',
  prompt=$$3/5 x 2/7 = ?$$,
  choices=$$["5/12","6/35","1/6","3/35"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Multiply across: 3 x 2 = 6 and 5 x 7 = 35, giving 6/35.$$
from public.lessons l where p.lesson_id=l.id and l.slug='fraction-operations' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$2/3 / (4/5) = ?$$,
  choices=$$["8/15","5/6","10/12","1/2"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$Flip 4/5 to 5/4 and multiply: 2/3 x 5/4 = 10/12 = 5/6.$$
from public.lessons l where p.lesson_id=l.id and l.slug='fraction-operations' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$What is 1/2 of 3/4?$$,
  choices=$$["3/8","1/3","3/6","4/6"]$$::jsonb, answer=$${"correct_index":0}$$::jsonb,
  explanation=$$'Of' means multiply: 1/2 x 3/4 = 3/8.$$
from public.lessons l where p.lesson_id=l.id and l.slug='fraction-operations' and p.sort_order=3;

-- percents-ratios (bundled quiz has 3 items; align all three)
update public.problems p set kind='multiple_choice',
  prompt=$$What is 20% of 250?$$,
  choices=$$["25","50","40","20"]$$::jsonb, answer=$${"correct_index":1}$$::jsonb,
  explanation=$$10% of 250 is 25, so 20% is 2 x 25 = 50.$$
from public.lessons l where p.lesson_id=l.id and l.slug='percents-ratios' and p.sort_order=1;
update public.problems p set kind='multiple_choice',
  prompt=$$A $50 shirt is on sale for $35. What percent discount is that?$$,
  choices=$$["15%","25%","30%","35%"]$$::jsonb, answer=$${"correct_index":2}$$::jsonb,
  explanation=$$The discount is $15, and 15/50 = 0.30 = 30% off.$$
from public.lessons l where p.lesson_id=l.id and l.slug='percents-ratios' and p.sort_order=2;
update public.problems p set kind='multiple_choice',
  prompt=$$If the ratio of cats to dogs is 2:3 and there are 20 cats, how many dogs are there?$$,
  choices=$$["30","25","15","40"]$$::jsonb, answer=$${"correct_index":0}$$::jsonb,
  explanation=$$2 parts = 20 cats, so 1 part = 10. Dogs are 3 parts = 30.$$
from public.lessons l where p.lesson_id=l.id and l.slug='percents-ratios' and p.sort_order=3;
