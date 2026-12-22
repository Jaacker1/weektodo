import { describe, expect, it } from "vitest";
import MarkdownIt from "markdown-it";
import markdownTargetBlankLinks from "../src/helpers/markdownTargetBlankLinks";

describe("markdownTargetBlankLinks", () => {
  it("adds target and rel attributes to rendered links", () => {
    const md = new MarkdownIt();
    markdownTargetBlankLinks.renderBlankLinks(md);
    const html = md.render("[WeekToDo](https://weektodo.me)");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
