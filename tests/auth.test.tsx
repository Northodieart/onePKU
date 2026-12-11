import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Auth from "../src/components/Auth";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function mount(scope?: "treehole", poll = { state: "pending", message: "" }) {
  const kinds: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url, options) => {
      const body = JSON.parse(options.body);
      kinds.push(body.kind);
      const data =
        body.kind === "authBegin"
          ? { id: "q1", qr: "data:image/png;base64,AA==" }
          : body.kind === "authPoll"
            ? poll
            : { ok: true };
      return {
        ok: true,
        json: async () => ({
          data,
          error: null,
          warnings: [],
          stale: false,
          generation: "t",
          updatedAt: "",
        }),
      };
    }),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Auth service="course" scope={scope} onClose={() => {}} />
    </QueryClientProvider>,
  );
  return kinds;
}

it("fetches the login QR code as soon as the dialog opens", async () => {
  const kinds = mount();
  expect(await screen.findByAltText("教学网登录二维码")).toHaveAttribute(
    "src",
    "data:image/png;base64,AA==",
  );
  expect(kinds).toContain("authBegin");
  expect(
    screen.queryByRole("button", { name: "获取登录二维码" }),
  ).not.toBeInTheDocument();
});

it("does not send an SMS code automatically", () => {
  const kinds = mount("treehole");
  expect(screen.getByRole("button", { name: "发送验证码" })).toBeEnabled();
  expect(kinds).not.toContain("smsSend");
  expect(kinds).not.toContain("authBegin");
});

it("defaults password login to a single service", async () => {
  mount();
  fireEvent.click(screen.getByRole("button", { name: "改用账号密码登录" }));
  const boxes = screen.getAllByRole("checkbox");
  expect(boxes[0]).not.toBeChecked();
});

it("keeps the QR visible and shows the server message during intermediate authentication", async () => {
  mount(undefined, { state: "pending", message: "请在手机确认" });
  expect(
    await screen.findByRole("alert", {}, { timeout: 4500 }),
  ).toHaveTextContent("请在手机确认");
  expect(screen.getByAltText("教学网登录二维码")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "重新获取二维码" }),
  ).not.toBeInTheDocument();
});
