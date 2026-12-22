# The Story product roadmap

The Story connects Scripture study with the places, journeys, and historical world behind the text. [GitHub Issues](https://github.com/Cwagne17/the-story/issues) contains the acceptance criteria and status of individual work items.

## Current milestone

The [Scripture, branding, and product foundation milestone](https://github.com/Cwagne17/the-story/milestone/1) groups [branding and installation metadata](https://github.com/Cwagne17/the-story/issues/1), [in-app BSB and WEB reading](https://github.com/Cwagne17/the-story/issues/4), [public documentation](https://github.com/Cwagne17/the-story/issues/3), and [Project board setup](https://github.com/Cwagne17/the-story/issues/16).

## Future priorities

The [shared map scene plan](MAP_SCENE_PLAN.md) describes the contract and its first integration with the story catalog.

| Priority | Direction |
| --- | --- |
| P1 | [Shared map scenes](https://github.com/Cwagne17/the-story/issues/2), [source-backed story content](https://github.com/Cwagne17/the-story/issues/19), [internal Story Studio](https://github.com/Cwagne17/the-story/issues/5), [curated story player](https://github.com/Cwagne17/the-story/issues/7), [historical timeline](https://github.com/Cwagne17/the-story/issues/6), [Bible-first exploration](https://github.com/Cwagne17/the-story/issues/8), and [Expo migration and frontend standards](https://github.com/Cwagne17/the-story/issues/20) |
| P2 | Authorized translation research and integrations for [ESV](https://github.com/Cwagne17/the-story/issues/9), [NIV](https://github.com/Cwagne17/the-story/issues/10), and [NASB](https://github.com/Cwagne17/the-story/issues/12), plus [dynamic object storage when needed](https://github.com/Cwagne17/the-story/issues/11) |
| P3 | [Authentication and persistence](https://github.com/Cwagne17/the-story/issues/13), [user-created stories](https://github.com/Cwagne17/the-story/issues/14), and [connected biblical entities](https://github.com/Cwagne17/the-story/issues/15) |

## GitHub Projects

Use [The Story project](https://github.com/users/Cwagne17/projects/2) to see priorities and active work. The **Prioritized backlog** groups issues by priority, the **Status board** shows work in flight, and the **Roadmap** supports scheduling. Issues hold acceptance criteria and dependencies. The project is private, and GitHub CLI needs the `project` scope to update it.

### Working in parallel

1. Pick a **Ready** issue with no **Work branch** and check its dependencies and linked pull requests.
2. Before editing, move it to **In progress** and set **Work branch** to the branch you will use. Work in a separate checkout or Git worktree so simultaneous sessions can keep their changes isolated. If another session already claimed the issue, choose a different one.
3. Open a PR that references the issue, move the item to **In review**, and leave any handoff notes on the issue or PR. Move it to **Done** after the PR is merged and validated.
4. If work pauses and another session can take over, record the branch, remaining work, and any blockers on the issue. Clear **Work branch** and return the item to **Ready** only when it is available to claim again.

## Studio and terrain

[Story Studio brief](STORY_STUDIO.md) tracks #5 alongside [atlas colors and elevation detail](https://github.com/Cwagne17/the-story/issues/23) on one branch. [Studio editing and Scripture navigation](https://github.com/Cwagne17/the-story/issues/25) extends the editor to the public menu using the shared atlas renderer. Local draft editing and JSON import precede any account or publishing work.

## Library and accounts

[Library and private drafts](https://github.com/Cwagne17/the-story/issues/27) and [authentication and persistence](https://github.com/Cwagne17/the-story/issues/13) cover the 0.4.0 work. See the [architecture and activation guide](LIBRARY.md). Sharing, moderation and publishing remain with [#14](https://github.com/Cwagne17/the-story/issues/14).
