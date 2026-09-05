-- 0009_author_teach_beats.sql
-- Phase 2 of the lesson-teaching upgrade: add progressive `teach` beats to the
-- 10 authored DB lessons so the Learn step teaches in scaffolded steps instead
-- of one paragraph. Additive + idempotent: merges a `teach` key into the existing
-- content jsonb (re-running just overwrites teach). The 3 bundled-slug lessons keep
-- their bundled content and are intentionally untouched.

update public.lessons set updated_at = now(),
  content = content || $json${
  "teach": [
    {
      "title": "Left is less",
      "body": "On the number line, negatives sit to the left of zero — and the further left, the smaller. The number further right is always the greater one.",
      "example": {
        "problem": "-5 vs -2",
        "result": "-2 is greater"
      }
    },
    {
      "title": "Adding moves right, subtracting moves left",
      "body": "Adding slides you right; subtracting slides you left. So adding a negative moves left, and subtracting a negative moves right.",
      "example": {
        "problem": "3 + (-5)",
        "result": "-2"
      },
      "takeaway": "Two minuses in a row turn around and head right."
    }
  ]
}$json$::jsonb
  where slug = 'number-line-negatives';

update public.lessons set updated_at = now(),
  content = content || $json${
  "teach": [
    {
      "title": "Factors divide evenly",
      "body": "A factor divides a number with nothing left over. List them in pairs and you catch them all.",
      "example": {
        "problem": "factors of 12",
        "result": "1, 2, 3, 4, 6, 12"
      }
    },
    {
      "title": "Multiples skip-count up",
      "body": "A multiple is what you get multiplying by whole numbers — that number's times-table, going on forever.",
      "example": {
        "problem": "multiples of 6",
        "result": "6, 12, 18, ..."
      }
    },
    {
      "title": "GCF and LCM",
      "body": "The GCF is the biggest factor two numbers share; the LCM is the smallest multiple they share.",
      "example": {
        "problem": "GCF(12, 18)",
        "result": "6"
      },
      "takeaway": "GCF simplifies fractions; LCM finds common denominators."
    }
  ]
}$json$::jsonb
  where slug = 'factors-multiples';

update public.lessons set updated_at = now(),
  content = content || $json${
  "teach": [
    {
      "title": "Top and bottom",
      "body": "In a/b the bottom (denominator) is how many equal pieces the whole is cut into; the top (numerator) is how many you take.",
      "example": {
        "problem": "3/4",
        "result": "3 of 4 pieces"
      }
    },
    {
      "title": "Equivalent fractions",
      "body": "Multiply or divide the top AND bottom by the same number and the amount stays the same — that is how a fraction renames itself.",
      "example": {
        "problem": "1/2",
        "result": "2/4 = 3/6"
      },
      "takeaway": "Simplify by dividing both by their GCF."
    },
    {
      "title": "Comparing",
      "body": "To compare or add fractions, give them a common denominator first so the pieces are the same size.",
      "example": {
        "problem": "1/2 vs 2/5",
        "result": "5/10 vs 4/10"
      }
    }
  ]
}$json$::jsonb
  where slug = 'fractions-basics';

update public.lessons set updated_at = now(),
  content = content || $json${
  "teach": [
    {
      "title": "Places shrink by tens",
      "body": "Right of the decimal point: tenths, then hundredths, then thousandths — each place is a tenth of the one before.",
      "example": {
        "problem": "0.07",
        "result": "7 hundredths"
      }
    },
    {
      "title": "Rounding",
      "body": "To round to a place, look only at the single digit just to its right: 5 or more rounds up, 4 or less leaves it.",
      "example": {
        "problem": "3.47 to tenths",
        "result": "3.5"
      },
      "takeaway": "Only the next digit decides — ignore the rest."
    },
    {
      "title": "Comparing",
      "body": "Line up the decimal points and compare place by place from the left.",
      "example": {
        "problem": "0.6 vs 0.59",
        "result": "0.6 is bigger"
      }
    }
  ]
}$json$::jsonb
  where slug = 'decimals-rounding';

update public.lessons set updated_at = now(),
  content = content || $json${
  "teach": [
    {
      "title": "PEMDAS order",
      "body": "Work in this order: Parentheses, Exponents, then Multiplication/Division, then Addition/Subtraction.",
      "example": {
        "problem": "2 + 3 × 4",
        "result": "14"
      }
    },
    {
      "title": "Same rank, left to right",
      "body": "Multiplication and division share one rank — do whichever comes first left to right. Addition and subtraction work the same way.",
      "example": {
        "problem": "8 ÷ 4 × 2",
        "result": "4"
      },
      "takeaway": "It is not M before D — it is left to right."
    }
  ]
}$json$::jsonb
  where slug = 'order-of-operations';

update public.lessons set updated_at = now(),
  content = content || $json${
  "teach": [
    {
      "title": "Repeated multiplication",
      "body": "An exponent counts how many times you multiply the base by itself.",
      "example": {
        "problem": "2^4",
        "result": "16"
      }
    },
    {
      "title": "Same-base rules",
      "body": "Multiply same bases by adding exponents; divide by subtracting; raise a power to a power by multiplying. Any nonzero base to the 0 is 1.",
      "example": {
        "problem": "a^2 × a^3",
        "result": "a^5"
      },
      "takeaway": "Add to multiply, subtract to divide."
    },
    {
      "title": "What the exponent touches",
      "body": "An exponent only acts on what it sits directly on. A minus sign stays outside unless it is inside the parentheses.",
      "example": {
        "problem": "(-3)^2 vs -3^2",
        "result": "9 vs -9"
      }
    }
  ]
}$json$::jsonb
  where slug = 'exponents-powers';

update public.lessons set updated_at = now(),
  content = content || $json${
  "teach": [
    {
      "title": "Variables and terms",
      "body": "A variable is a letter standing for a number. A term is a number, a variable, or their product; the coefficient is the number multiplying the variable.",
      "example": {
        "problem": "in 3x",
        "result": "coefficient is 3"
      }
    },
    {
      "title": "Combine like terms",
      "body": "Terms with the same variable part can be added together — just add their coefficients.",
      "example": {
        "problem": "3x + 5x",
        "result": "8x"
      },
      "takeaway": "3x and 5 are not like terms — leave them apart."
    },
    {
      "title": "Evaluate",
      "body": "To evaluate, substitute the number for the variable, then simplify. Product means multiply; sum means add.",
      "example": {
        "problem": "2x + 1 at x = 4",
        "result": "9"
      }
    }
  ]
}$json$::jsonb
  where slug = 'expressions-variables';

update public.lessons set updated_at = now(),
  content = content || $json${
  "teach": [
    {
      "title": "Keep the balance",
      "body": "An equation says two sides are equal. Do the SAME thing to both sides and the balance holds.",
      "example": {
        "problem": "x + 3 = 7",
        "result": "x = 4"
      }
    },
    {
      "title": "Undo with inverses",
      "body": "Peel operations off the variable using their inverse: subtract undoes add, divide undoes multiply.",
      "example": {
        "problem": "2x = 10",
        "result": "x = 5"
      },
      "takeaway": "Always check by plugging your answer back in."
    }
  ]
}$json$::jsonb
  where slug = 'solving-equations';

update public.lessons set updated_at = now(),
  content = content || $json${
  "teach": [
    {
      "title": "Perimeter = around",
      "body": "Perimeter is the distance around a shape — add up every side.",
      "example": {
        "problem": "rectangle 5 by 3",
        "result": "P = 16"
      }
    },
    {
      "title": "Area = surface",
      "body": "Area is the space inside, in square units. Rectangle = length × width; triangle = ½ × base × height.",
      "example": {
        "problem": "rectangle 5 by 3",
        "result": "A = 15"
      },
      "takeaway": "Perimeter is a length; area is in squared units."
    }
  ]
}$json$::jsonb
  where slug = 'perimeter-area';

update public.lessons set updated_at = now(),
  content = content || $json${
  "teach": [
    {
      "title": "Degrees",
      "body": "Angles measure turn in degrees: a right angle is 90, a straight angle is 180.",
      "example": {
        "problem": "right angle",
        "result": "90°"
      }
    },
    {
      "title": "Pairs that add up",
      "body": "Complementary angles add to 90; supplementary add to 180. A straight line is 180; all the way around a point is 360.",
      "example": {
        "problem": "supplement of 130°",
        "result": "50°"
      }
    },
    {
      "title": "Crossing lines",
      "body": "When two lines cross, the opposite (vertical) angles are equal.",
      "example": {
        "problem": "vertical angles",
        "result": "equal"
      }
    }
  ]
}$json$::jsonb
  where slug = 'angles-lines';
