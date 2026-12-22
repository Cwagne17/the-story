import { UserManager, WebStorageStateStore } from "oidc-client-ts";
import { z } from "zod";
import { maxBytes, page, storyInfo, type CloudStory, type Request, type StoryInfo } from "./contract";
import { storySchema, type Draft } from "../studio/story";

const objectUrl = z.url().refine(value => {
  const url = new URL(value);
  return url.protocol === "https:" || (process.env.NODE_ENV === "development" && url.origin === "http://127.0.0.1:19000");
});
const authority = process.env.NEXT_PUBLIC_STORY_ISSUER;
const login = process.env.NEXT_PUBLIC_STORY_LOGIN;
const clientId = process.env.NEXT_PUBLIC_STORY_CLIENT;
const endpoint = process.env.NEXT_PUBLIC_STORY_LIBRARY;
export const configured = !!(authority && login && clientId && endpoint);
let manager: UserManager | undefined;
function auth() {
  if (!authority || !login || !clientId) throw Error("Sign-in is unavailable.");
  return manager ??= new UserManager({
    authority, client_id: clientId, redirect_uri: location.origin + "/", scope: "openid email",
    response_type: "code", automaticSilentRenew: false,
    userStore: new WebStorageStateStore({ store: sessionStorage }),
    stateStore: new WebStorageStateStore({ store: sessionStorage }),
    metadata: {
      issuer: authority, authorization_endpoint: login + "/oauth2/authorize",
      token_endpoint: login + "/oauth2/token", revocation_endpoint: login + "/oauth2/revoke",
    },
  });
}

let callback: Promise<boolean> | undefined;
export async function startSession() {
  if (!configured) return false;
  const query = new URLSearchParams(location.search);
  if (query.has("state") && (query.has("code") || query.has("error"))) {
    callback ??= auth().signinRedirectCallback().then(() => true).finally(() => {
      history.replaceState(history.state, "", location.pathname);
    });
  }
  return callback ?? auth().getUser().then(user => !!user);
}
export const signIn = async () => auth().signinRedirect();
export async function signOut() {
  const client = auth();
  await client.revokeTokens(["refresh_token"]).catch(() => undefined);
  await client.removeUser();
  const params = new URLSearchParams({ client_id: clientId!, logout_uri: location.origin + "/" });
  location.assign(login + "/logout?" + params);
}

async function call(body: Request) {
  const client = auth();
  const session = await client.getUser();
  const user = session?.expired && session.refresh_token ? await client.signinSilent() : session;
  if (!user || user.expired) throw Error("Session expired. Sign in again.");
  const response = await fetch(endpoint!, {
    method: "POST", headers: { Authorization: "Bearer " + user.access_token, "Content-Type": "application/json" },
    body: JSON.stringify(body), cache: "no-store",
  });
  if (response.status === 409) throw Error("Story changed elsewhere. Download your edits before reopening.");
  if (response.status === 404) throw Error("Story unavailable. Refresh your library.");
  if (!response.ok) throw Error("Library unavailable. Try again or save a local copy.");
  return response.json();
}
export const listStories = async (cursor?: z.infer<typeof page>["cursor"]) =>
  page.parse(await call({ action: "list", cursor }));
export const deleteStory = ({ id, revision }: StoryInfo) => call({ action: "delete", id, revision });

export async function openStory(id: string): Promise<CloudStory> {
  const { url, info } = z.object({ url: objectUrl, info: storyInfo }).parse(await call({ action: "open", id }));
  const response = await fetch(url, { cache: "no-store", credentials: "omit" });
  if (!response.ok) throw Error("Could not open this story.");
  const draft = storySchema.parse(await response.json());
  return { info, draft };
}

export async function saveStory(draft: Draft, target?: StoryInfo) {
  const blob = new Blob([JSON.stringify(storySchema.parse(draft))], { type: "application/json" });
  if (blob.size > maxBytes) throw Error("Story exceeds 8 MB.");
  const post = z.object({ url: objectUrl, fields: z.record(z.string(), z.string()), upload: z.uuid() })
    .parse(await call({ action: "upload" }));
  const form = new FormData();
  for (const [name, value] of Object.entries(post.fields)) form.append(name, value);
  form.append("file", blob, "story.json");
  const response = await fetch(post.url, { method: "POST", body: form, credentials: "omit" });
  if (!response.ok) throw Error("Upload failed. Try again or save a local copy.");
  return storyInfo.parse(await call({
    action: "save", upload: post.upload, target: target && { id: target.id, revision: target.revision },
  }));
}
