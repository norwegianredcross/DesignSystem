import type { StoryFn } from "@storybook/react";

/**
 * Creates a story from raw HTML to show how components render in plain HTML.
 */
export function createHtmlStory(htmlContent: string, options?: Record<string, unknown>): StoryFn {
  const story: StoryFn = () => {
    return <div dangerouslySetInnerHTML={{ __html: htmlContent }} />;
  };
  
  story.parameters = {
    htmlSource: htmlContent,
    docs: {
      source: {
        code: htmlContent,
        language: 'html',
        type: 'code'
      }
    },
    ...options
  };
  
  return story;
}