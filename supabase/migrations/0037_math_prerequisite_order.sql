-- 0037: math lesson order by prerequisite (not authoring date).
-- Picture the line, then move, then distance; fractions meaning before operations;
-- algebra like-terms before solving.

update public.lessons set sort_order = 1 where slug = 'number-line-negatives';
update public.lessons set sort_order = 2 where slug = 'adding-subtracting-integers';
update public.lessons set sort_order = 3 where slug = 'integers-absolute-value';
update public.lessons set sort_order = 4 where slug = 'multiply-divide-integers';
update public.lessons set sort_order = 5 where slug = 'factors-multiples';
update public.lessons set sort_order = 6 where slug = 'prime-factorization';

update public.lessons
  set title = 'Absolute Value',
      summary = 'Distance from zero. The bars |x| never go negative.'
where slug = 'integers-absolute-value';

update public.lessons set sort_order = 1 where slug = 'fractions-basics';
update public.lessons set sort_order = 2 where slug = 'comparing-fractions';
update public.lessons set sort_order = 3 where slug = 'mixed-numbers';
update public.lessons set sort_order = 4 where slug = 'adding-fractions';
update public.lessons set sort_order = 5 where slug = 'fraction-operations';

update public.lessons set sort_order = 1 where slug = 'decimals-rounding';
update public.lessons set sort_order = 2 where slug = 'decimal-operations';
update public.lessons set sort_order = 3 where slug = 'percents-ratios';
update public.lessons set sort_order = 4 where slug = 'percent-change';
update public.lessons set sort_order = 5 where slug = 'rates-unit-rates';
update public.lessons set sort_order = 6 where slug = 'solving-proportions';

update public.lessons set sort_order = 1 where slug = 'expressions-variables';
update public.lessons set sort_order = 2 where slug = 'combining-like-terms';
update public.lessons set sort_order = 3 where slug = 'distributive-property';
update public.lessons set sort_order = 4 where slug = 'solving-equations';
update public.lessons set sort_order = 5 where slug = 'two-step-equations';
update public.lessons set sort_order = 6 where slug = 'one-step-inequalities';
update public.lessons set sort_order = 7 where slug = 'intro-to-functions';
