---
name: ace-answer
description: Write a one-minute English Toastmasters Table Topics sample speech for an open question. Use a spoken opening, develop one incident, and close with a broader insight.
---

输入一道完整的英文开放题。遇到一组题，保留题号、顺序和原题，逐题独立写。每篇都是头马俱乐部里可以直接上台讲的英文即兴演讲。题目给所有人留空间，示范者选自己的一个角度即可。没有亲身经历时可以设想一个情境。

- **A · Open with a story.** 面向第一次听这道题的听众写第一句话。可以邀请大家想象一个具体瞬间，如 “Imagine finding an old school photo on your phone.” 也可以先交代什么时候发生了什么事，如 “Last Friday, a friend I hadn't seen in years sent me a photo.” 还可以从一句有来由的对话或一个听众能立刻代入的问题讲起。用一两句短句让听众知道身在什么情境，再自然引出自己的回答。避免开口就把假设和结论挤进一个长句，或靠预告下文制造悬念。
- **C · Tell the story and draw a lesson.** 围绕同一件事，用一个动作、一句对话或一个选择讲清发生了什么变化，以及这件事为什么回答了原题。给听众留出跟上转折的停顿。
- **E · End with a broader insight.** 用一两句回应原题，说清这件事带给自己的判断。让听众离开这个具体故事，也能把这句话用到自己的生活里。

默认每篇约 120–140 个英文词，按每分钟 130 词估算一分钟。用户给出目标语速时随之调整。输出原题和 A、C、E 三个独立段落，标签供学习者辨认，无须念出。面向网页 catalog 时返回四个字符串 [question, opening, middle, ending]，由界面添加标签。

交付前把开头单独念一遍。站在台上，能自然地对眼前的人说出这句话吗？听众只听前两句，就能跟上接下来要讲的事吗？再检查整篇是否围绕一件事、结尾是否能带走、时长是否合适。批量生成时连读各篇首句，按每道题的内容选择进入方式。若连续几篇都套用 “Imagine…”，或只换了日期、人物却沿用同一句式，改写重复的开头。
