# Leaving All of Tableau Workbook Creation to Generative AI (Experimental)

> ℹ️ Memo (not part of the body; wix-sync push drops this block)
>
> - Source: the published Japanese article, pulled 20261012 with `wix-sync pull --published` into the JP folder's published.md (identical to its draft_user.md at that time). Structure, headings, figure order and code-block callouts follow it 1:1.
> - Lint: the draft-lint gate is tuned for Japanese. Its NGs here (character-based sentence length, "## count", English-quote count, opening/closing heading names) are not applicable to an English translation, so they were left as-is. Heading count (10) mirrors the JP published version.
> - The X embed (Tableau's plugin announcement, a Wix HTML node in the JP post) is a plain link line here. Embed it in Wix if you want the card.
> - Links to the author's JP-only articles and the Zenn article are marked "(in Japanese)". The Claude Code docs link points to /docs/en/.
> - Cost section: the JP text's yen labor estimate was dropped (author's decision 20261012: rates differ by country, so no amount is given; only the hours remain).

```
Published: 2026/10/12
Last updated: 2026/10/12
```

This article is about an experiment in having generative AI, specifically Claude Code, build a Tableau workbook from scratch, and about what I came to feel through that experience.

I had two motives for trying this.

The first was technical curiosity. In September, Tableau released a plugin for Codex, and it included a well-organized workbook schema and references. I wanted to see how much of workbook creation can be handed to generative AI today.

Tableau's announcement on X: [https://x.com/tableau/status/2099256905239535988](https://x.com/tableau/status/2099256905239535988)

The second was a follow-up to what I wrote in my recent article, [Thinking About the AI🤝BI Worldview](https://www.yarakawa.com/single-post/ai-bi-collaboration-2026-09) (in Japanese).

Granting that BI platforms are still needed, I don't think it's quite right that converting things into a platform's own format keeps costing so much effort.

For example, generative AI can give you something in HTML almost instantly, yet sharing it across an organization still means a person has to spend time rebuilding it by hand. That world doesn't feel great, does it?

To take direct advantage of the speed, efficiency, and quality that generative AI brings, I wanted to explore building Tableau workbooks with it.

![The gap between an HTML mock and a BI platform — I'd like AI to speed this up too](images/fig_html-to-bi-gap.png)

For the subject of the experiment, I used [Workout Wednesday 2026 Week 40](https://workout-wednesday.com/2026w40tab/), a challenge I was in charge of setting.

I used generative AI for every step of building the challenge workbook. And I got it to a publishable state with almost no editing in Tableau Desktop.

There turned out to be a lot I wanted to say, so I split the article into two parts.

- The first part covers how "most of workbook creation can be left to generative AI," and why that matters.
  - It's for readers who want to try this right away and feel the value for themselves.
- The second part looks back on the experiment and describes the process of getting to the point where most of it could be left to AI.
  - On top of the first part, it shows how I actually worked with generative AI.
  - It's mainly for readers who want a picture of what collaborating with generative AI looks like.

The skills and other AI assets I used in this experiment are published below.

It could also be a good idea to have your AI read this repository and explore it interactively.

[https://github.com/YoshitakaArakawa/wow-challenge-creator](https://github.com/YoshitakaArakawa/wow-challenge-creator)

With that, I hope you'll join me in exploring a world where "Tableau workbook creation is left to generative AI."

---

## The Bottom Line: Most of the Work Could Be Left to AI

The conclusion is that "most of workbook creation can be left to AI." On top of that, the result was faster and cheaper than building it by hand, and the workbook came out in a shape that's easy for people to revise later.

What I had it build was a mobile dashboard that answers Yes / No to whether sales and profit for a selected week were better than usual, and better than the same period last year.

We agreed on the challenge in HTML first, then had it rebuilt as a workbook.

On the left of the figure is the dashboard I had AI make in HTML; on the right is the Tableau dashboard AI generated. I fine-tuned things like font sizes through conversation, so it isn't a perfect reproduction of the HTML. But in essence, the experience was "something AI made quickly gets reproduced quickly as a workbook."

![The design agreed in HTML, and the dashboard it built](images/fig_html-vs-final.png)

The inside of the workbook is also organized so that a person can read it and rework it.

If you open [the actual challenge workbook](https://public.tableau.com/app/profile/yoshitaka6076/viz/WOW2026W40CanYouBuildaWeeklyCheck-InDashboard/WOW2026W40), you'll see that it also achieves [the kind of organization for maintainability I wrote about in this article](https://www.yarakawa.com/single-post/tableau_maintainability_tips) (in Japanese).

Calculated fields are grouped by role into folders, and unneeded calculations were deleted along the way. The result is a fairly clean workbook.

AI handled everything from the visual prototype to generating the workbook XML, publishing to Tableau Cloud, checking the render, and cross-checking the values.

My part was only to say what I wanted (what it's for, which data, and how to show it) and to check the finished product at the end.

During the build, one round trip, from telling it "here's what I want" or "here's how I'd like it changed," through the series of operations, to checking the render, took just 1–2 minutes.

(Of course, the initial task of building the whole workbook took a bit longer. But once the workbook was assembled, each round of revisions really did take just a few minutes.)

![The final collaboration flow. Round trips for fixes were really fast...](images/fig_workflow.png)

By the way, when you change one thing in Tableau (and this is true of many other things), it's rare that you only need to change that one spot, isn't it?

For example, say you decide "we don't need this data shown anymore" and want to remove one view. That brings along tasks like these:

- Deleting the calculated fields that view used
- Checking how the calculated fields' dependencies are organized (checking "is it really OK to delete this?")
- Deleting the sheet (if needed)
- Deleting text related to the displayed data
- Publishing and checking the render
- etc...

I could leave all of this to AI as well.

![Just say what you want, and it handles the accompanying tasks too](images/fig_one-instruction-reach.png)

---

## It's Fairly Cheap, Too

Even granting that generative AI works well, you'll want to know what it costs.

In short, given an HTML file with agreed requirements and an agreed look, the cost of reproducing it as a workbook came down to about $5.

I say "came down" because this experiment went through trial and error to get there. Please read it as: assuming enough AI assets are already in place, this is roughly what building this dashboard costs.

![What building the workbook ended up costing](images/fig_cost-before-after.png)

```
Note: what the ~$5 rebuild involved

- I handed over only two things: the requirements document and the HTML whose look had been agreed
- No person was involved along the way; AI on its own autonomously ran five rounds of: write the workbook → publish → check the render as an image and fix
- Publishing failed in round 1; from round 2 on, it progressed in a form that rendered
- Small visual differences remained, such as how tooltips and legends looked, so a separate finishing conversation is still needed
```

Building a workbook like this by hand would take a few hours, or a few days depending on the person. Compared with that much of someone's working time, being able to build it cheaply and effectively together with AI, in a form that reproduces expert know-how, seems like a pretty good deal to me.

---

## Summary of the First Part

As I've shown so far, it felt like you can get a better-quality workbook, faster and cheaper than building it by hand. I think this is where things stand now.

And when generative AI is given enough knowledge and reference material, it has the advantage of making both the output and the process reasonably reproducible.

I believe the value lies here: with generative AI as a collaborator, even people who aren't used to Tableau Desktop can easily build and fix Tableau dashboards meant to be shared across an organization.

I also came away feeling that the gap I raised at the start, agreeing on a look in an HTML prototype and then putting it into a workbook, can likely be crossed with the help of generative AI.

Agree on the broad shape of the design in HTML, and leave the conversion to the BI platform to AI. Leave the fixes that come up while running a dashboard to AI as well.
In the Tableau world, I suspect this is the way Creator users will increasingly be expected to work.

![People get to focus on requests and judgment](images/fig_concept.png)

Knowledge and expertise about operating Tableau will be called on less. Instead, I think we'll be expected to spend our time and effort on the question of "why, which data, and how to show it."

This is just my impression from this one experiment, but it felt like a good change. Spending less time on hands-on work and more time thinking about what kind of dashboard to build was a very positive experience. I like spending time on purposes and the goals we want to reach.

Whether it's [my WOW challenge-building repository](https://github.com/YoshitakaArakawa/wow-challenge-creator), [Tableau's official plugin](https://github.com/tableau/tableau-plugin), or anything else, please do try having AI build a workbook. Let's accelerate AI🤝BI. I think it's better to experience it sooner rather than later. It's fun!

---

## The Second Part: Getting to the Point Where AI Could Take It On

What I wrote in the first part is the story after the skills and references were in place. Getting there took trial and error. The first workbook AI made could be opened in Tableau, but it was far from the model.

In the second part, I'll split the journey into these four pieces:

- What I borrowed from the Tableau plugin, and how far that got me
- Making it possible for AI to check renders on its own
- Filling in the gaps with best practices and practical know-how
- How things were built once the skills and references were in place, and how my role changed

It started with an HTML prototype, and went back and forth between generating the workbook and changing the look in HTML, before finally arriving at the finished dashboard.

![From prototype to finished version](images/fig_versions.png)

---

## The Tableau Plugin, and What I Borrowed From It

```
Note on the Tableau plugin

What I describe about the plugin is based on information as of the time of writing (October 11, 2026).
Please check the GitHub repository for the latest information.
```

In Claude Code and similar tools, a plugin is a mechanism that bundles skills, MCP servers, hooks, and so on into a single folder so they can be installed together.
Plugins are generally installed from a list called a marketplace.

```
Plugin references:
[Plugins overview (Claude Code Docs)](https://code.claude.com/docs/en/plugins/overview)
[Package your plugin (OpenAI Codex Docs)](https://developers.openai.com/plugins/build/plugins)
```

![Plugin overview](images/fig_plugin-concept.png)

For Tableau, Salesforce has published [tableau-plugin](https://github.com/tableau/tableau-plugin) on GitHub. It's a plugin for Codex that connects to Tableau's MCP server. It has skills for finding Tableau content, rendering views, and building and fixing workbooks.

![What's inside tableau-plugin. The three dark boxes are what I used](images/fig_tableau-plugin.png)

The workbook-building skill (tableau-workbook-authoring) covers building a workbook from chart templates or by hand-editing XML, through validation, to publishing and rendering via MCP.

In this experiment, I borrowed the materials for writing workbook XML from this skill. I didn't install it into Claude Code as a plugin; instead, I copied these files into my own repository and used them from my own skills.

Specifically, I used the following materials:

- Workbook schemas for each Tableau version (XSD; 2025.1 through 2026.2 are bundled this time)
- Syntax examples for each workbook element (JSON that abstracts the XML)
- A script that validates a workbook against the XSD

```
Note: why I didn't use the Tableau plugin as-is

It would have been nice to use it as-is...
The Tableau plugin is built to publish workbooks and check their renders through the MCP server Tableau provides. However, publishing via MCP may not be available depending on prerequisites such as site settings, and in my environment Tableau MCP alone couldn't complete the job.

Even if you run the MCP server yourself, publishing apparently requires enabling the feature and also setting up Amazon S3. See the following article for details (in Japanese).
[https://zenn.dev/cavernaria/articles/ed1060c67f26fd](https://zenn.dev/cavernaria/articles/ed1060c67f26fd)

Setting up these prerequisites on my end was difficult, and publishing itself is possible through the REST API, so this time I had AI call the REST API instead of using Tableau MCP. That's why I didn't use the plugin as-is and only borrowed its reference materials.
```

---

## A Workbook That Opened, But...

At first, I started from a skill I'd been using for a while (one that writes differences into a template workbook), with workbooks from past challenges as models.

Once I added a mechanism to check the structure against the plugin's schema (XSD), it quickly got as far as a workbook that opened in Tableau Desktop.

![The HTML used as the model, and the first version that opened](images/fig_first-open.png)

However, as you can see by comparing it with the HTML model on the left, the look is completely different.
Not only that, some parts didn't render correctly.

- The lower charts were blank. The cause was the apostrophe in "last year's" inside a calculation, which cut the string off there
- Amounts were shown 1000 times too large, and the color of this week's bar was reversed

Both happened even though the XSD validation passed.

XSD only checks structure, so errors in formulas, or missing declarations that Desktop silently fills in, don't show up until you open and render the workbook.

In other words, a correct structure doesn't guarantee that it opens in Tableau and renders correctly.

![What I want from a workbook, and the part the plugin materials I used can check](images/fig_correct-vs-renders.png)

The plugin materials I borrowed (the schema, syntax examples, and validation script) could only check whether the XML was structurally correct.

The plugin itself goes as far as publishing via MCP and displaying the render, but for the reason above I didn't use that path this time. My first impression was that I'd have to add everything beyond that myself.

There was one more problem, separate from rendering.

The workbook was built by brute force, creating each display element one calculated field at a time. It kept the same calculations separately for sales and profit, made even the start and width of background bands into calculated fields, and built the Yes / No text and notes separately for each of the four questions. As a result, it had ballooned to 87 calculated fields.

![A workbook built by brute force (painful)](images/fig_calc-87.png)

That makes it hard for people to keep revising the workbook from here, and hard to check whether it's built correctly.

So from here on, I gave AI tools to check its own work, and expanded what AI knows.

---

## Letting AI Check Renders on Its Own

At first, I fixed rendering problems one by one through conversation with AI.
I would open it in Desktop and point out what looked wrong. AI would look for the cause and fix the XML. For elements it didn't know how to write, I would do the same operation in Desktop, save, and have it copy that XML. That was the cycle.

If I could have used the plugin as-is, I should have been able to leave everything up to publishing via MCP and viewing the render to AI. Since that path wasn't available this time, I built the same thing myself with the Tableau Cloud REST API.

I made it so AI could run the whole sequence end to end: validating the fixed workbook, publishing to Tableau Cloud, and fetching the rendered image. In short, I made it possible for AI to check what it made by itself.

![Leave the build-and-check loop to AI too (should have done this first)](images/fig_one-command.png)

---

## Giving It Best Practices and Practical Know-How

Even once it could check renders, that alone doesn't get you beyond "it can make a workbook that works."

Best practices and knowledge about Tableau workbooks and building visualizations had to be handed to AI separately. I filled these in by having it build, fail, and repeat. (There are probably more efficient ways to go about it, but as an experiment I was fully prepared for trial and error...)

![I had AI build things and reinforced what was missing](images/fig_failures-to-scaffolds.png)

As an example, let's revisit the "87 calculated fields built by brute force" story from earlier. Once it had been given this knowledge and these practices, things were organized like this.

![It became able to build workbooks that people can read inside, too](images/fig_calc-folders.png)

The same calculations for sales and profit were merged into one set, background bands and average lines were drawn without calculated fields, and things that were no longer needed were removed. The remaining 24 were split into 5 folders by role.

---

## My Role Once AI Could Take On the Building

By the finishing stage, the back-and-forth with AI had become much lighter. Each round took 1–2 minutes, so I could throw out an instruction based on gut feeling, look at the render, and then decide what to do next.

Summarized, the actual exchanges looked like this.

![AI that can act on gut-feel instructions alone](images/fig_instructions-chat.png)

Partway through, I started using HTML to agree on the look.

I had AI prepare a page with the agreed HTML design and the dashboard rendered in Tableau side by side, and we talked while looking at the same screen.

Since the workbook could be published to Tableau Cloud, what it built was fetched as an image.

![The comparison page I actually used: HTML on the left, AI's notes on the open points in the middle (in Japanese), and the Tableau Cloud render on the right](images/fig_compare-page.png)

Once the overall shape was set, small fixes were faster done by having it edit the twb. Only when changing how something is shown (such as switching chart types) did we make a proposal in HTML first and decide together.

Even then, AI was the one producing the actual proposals; I was only responsible for requests and judgment.

Once AI could act this autonomously, the questions occupying my head started to change.

When I couldn't yet leave the building to AI, a fair amount of my thinking went to hands-on matters: how to edit the workbook, what to fix so it would open, and so on.

By the end, that had turned into time spent looking at what was built and asking whether this way of showing it is right, whether this is the right data, and what value this dashboard provides.

![As the range I could hand off widened, I could focus on the start and the end](images/fig_role-before-after.png)

Tableau operations stop being a hurdle, and you can build by simply following what you want to see.
Once AI can take on most of workbook creation, I think this is where the big value lies.

Through this experiment, I got a taste of that.

Could organizational use of BI become possible without requiring detailed Tableau or BI skills? Could we cross the gap I raised at the start? I felt that kind of excitement.

![AI bridges the gap between ideas and the BI platform](images/fig_gap-closed.png)

---

## Closing

So that was my experiment in leaving Tableau workbook creation to generative AI. Once the materials borrowed from the plugin were combined with skills and references written up from failures and decisions, I got to the point where most of the building could be handed off.

This time, it was an experiment using a single dashboard as an example. I think the essential value here is to run this experiment across multiple dashboards and workbooks too, and to keep growing and accumulating the knowledge and practices that can be fed back to AI.

Each time you build, write the failures and decisions back to the AI side. The next build can start from that scaffolding, so the range you can hand off should keep widening the more you do it.

![Every round of collaboration with AI builds up AI assets](images/fig_loop-closing.png)

If you have any questions, please reach out on X or LinkedIn. Thanks for reading!
