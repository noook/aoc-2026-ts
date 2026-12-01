/** Pages shaped like the real ones (text is made up). */

const page = (body: string): string =>
  `<!DOCTYPE html><html lang="en-us"><head><title>Day 1 - Advent of Code 2015</title></head><body><header></header><main>\n${body}\n</main></body></html>`;

const part1 = `<article class="day-desc"><h2>--- Day 1: Not Quite Lisp ---</h2><p>Santa is <em>trying</em> to deliver presents.</p>
<p>For example, suppose the attached document contained the following:</p>
<pre><code>(())
()()
</code></pre>
<p>Both of these result in floor <code><em>0</em></code>.</p>
<ul>
<li>The first step goes to <code><em>1</em></code>.</li>
</ul>
<p>Here is another one:</p>
<pre><code>)))
</code></pre>
<p>That ends on floor <code><em>-3</em></code>. To what floor do the instructions take Santa?</p>
</article>`;

const part2 = `<article class="day-desc"><h2 id="part2">--- Part Two ---</h2><p>Now find the <em>first</em> position.</p>
<p>For example:</p>
<pre><code>()())
</code></pre>
<p>Causes him to enter the basement at character position <code><em>5</em></code>.</p>
</article>`;

/** The page of a visitor who is not logged in, or who has not solved part one. */
export const PUZZLE_PART_ONE = page(
  `${part1}\n<p>To play, please identify yourself via one of these services:</p>\n<p><a href="/auth/github">[GitHub]</a></p>`,
);

export const PUZZLE_PART_ONE_LOGGED_IN = page(
  `${part1}\n<p>Although it hasn't changed, you can still <a href="/2015/day/1/input">get your puzzle input</a>.</p>`,
);

/** Part one solved with 232: part two is visible. */
export const PUZZLE_BOTH_PARTS = page(`${part1}\n<p>Your puzzle answer was <code>232</code>.</p>${part2}`);

export const PUZZLE_COMPLETE = page(
  `${part1}\n<p>Your puzzle answer was <code>232</code>.</p>${part2}\n<p>Your puzzle answer was <code>1783</code>.</p>\n<p>Both parts of this puzzle are complete! They provide two gold stars: **</p>`,
);

const answerPage = (text: string): string => page(`<article><p>${text}</p></article>`);

export const ANSWER_CORRECT = answerPage(
  `That's the right answer!  You are <span class="day-success">one gold star</span> closer to saving Christmas. <a href="/2015/day/1#part2">[Continue to Part Two]</a>`,
);
export const ANSWER_WRONG = answerPage(
  `That's not the right answer.  If you're stuck, make sure you're using the full input data set; there are also some general tips on the <a href="/2015/about">about page</a>. Please wait one minute before trying again. <a href="/2015/day/1">[Return to Day 1]</a>`,
);
export const ANSWER_TOO_HIGH = answerPage(
  `That's not the right answer; your answer is <span>too high</span>.  If you're stuck, make sure you're using the full input data set. Please wait one minute before trying again.`,
);
export const ANSWER_TOO_LOW = answerPage(
  `That's not the right answer; your answer is <span>too low</span>.  If you're stuck, make sure you're using the full input data set.`,
);
export const ANSWER_TOO_SOON = answerPage(
  `You gave an answer too recently; you have to wait after submitting an answer before trying again.  You have 4m 12s left to wait. <a href="/2015/day/1">[Return to Day 1]</a>`,
);
export const ANSWER_ALREADY_DONE = answerPage(
  `You don't seem to be solving the right level.  Did you already complete it? <a href="/2015/day/1">[Return to Day 1]</a>`,
);

export const ANSWER_WRONG_AFTER_MANY_GUESSES = answerPage(
  `That's not the right answer; your answer is <span>too low</span>.  If you're stuck, make sure you're using the full input data set. Because you have guessed incorrectly 5 times on this puzzle, please wait 5 minutes before trying again. <a href="/2015/day/1">[Return to Day 1]</a>`,
);
