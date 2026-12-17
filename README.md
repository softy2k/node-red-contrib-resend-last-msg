# node-red-contrib-resend-last-msg

A lightweight [Node-RED](https://nodered.org/) node that stores the last message it received and sends it again when you press its button or when it receives a control message.

It is useful for testing and debugging a flow without waiting for the original source to send new data.

## Requirements

- Node-RED 2.0.0 or later
- Node.js 12 or later

> **Note:** Node-RED **5.0.11 or later**, and **4.1.19 or later** in the 4.x series, need version **1.3.0** or later of this node. With version 1.2.0, the button sends an empty message and overwrites the stored one.

> **Breaking change in 2.0.0:** resent messages no longer contain `msg.req` and `msg.res`, also for nodes already in your flows. See [Upgrading to 2.0.0](#upgrading-to-200).

## Installation

From the Node-RED editor:

1. Open the menu and select **Manage palette**.
2. Go to the **Install** tab.
3. Search for `node-red-contrib-resend-last-msg` and click **Install**.

Or with npm, from your Node-RED user directory (usually `~/.node-red`):

```sh
npm install node-red-contrib-resend-last-msg
```

Restart Node-RED after installing with npm.

## Upgrading to 2.0.0

Before 2.0.0, a message received from an **http in** node was stored and resent together with `msg.req` and `msg.res`. From 2.0.0, these two properties are left out of the stored message by default, also for nodes already in your flows.

**You are affected if** a node placed after **resend last** reads `msg.req` or `msg.res` from a resent message, for example `msg.req.query`, `msg.req.params` or `msg.req.headers`. These reads now fail with an error such as `Cannot read properties of undefined`.

**You are not affected if** your messages do not come from an **http in** node, or if you only use `msg.payload` and other properties. New messages still pass through complete, with `msg.req` and `msg.res`.

**What to do**, if you are affected, choose one:

- Copy the values you need into other properties before the **resend last** node. This is the recommended way:

  ```js
  msg.query = msg.req.query;
  return msg;
  ```

- Or restore the previous behavior: open the node, turn off **Don't store msg.req and msg.res** and deploy.

## Usage

Place the **resend last** node on any wire in your flow. Each time it receives a message, it:

1. stores a copy of the message, replacing the previous one;
2. increases the message counter;
3. passes the message on to its output.

Press the node's button to send the stored message again. Resending does not change the counter.

Good to know:

- The stored message and the counter are kept in memory only. They are lost when Node-RED restarts or when the node is redeployed.
- The button is disabled while the node has undeployed changes.

## Options

| Option | Default | Description |
| --- | --- | --- |
| **Resend only msg.payload** | Off | Stores only `msg.payload`, so only the payload can be resent. New messages still pass through complete. |
| **Don't store msg.req and msg.res** | On | Leaves `msg.req` and `msg.res` out of the stored message. New messages still pass through complete. |
| **Show Input Counter** | On | Shows the number of received messages in the node status. |
| **Reset counter at a specific time** | Off | Resets the counter to `0` at the chosen time, on the chosen days of the week. Select at least one day, otherwise the counter is not reset. Available only when the counter is shown. |

### Messages from an http in node

A request can be answered only once. By default, the node leaves `msg.req` and `msg.res` out of the stored message, so it does not keep the request and its connection in memory.

If a resent message reaches an **http response** node, that node shows a "No response object" warning. To avoid it, place the **resend last** node on a branch that does not lead to the **http response** node.

## Control messages

You can also control the node by sending it a message with the `msg._ResendLastMsg` property. Control messages are not stored, counted or passed on to the output.

| Property | Value | Effect |
| --- | --- | --- |
| `resend` | `true` | Sends the whole stored message. |
| `resend` | Property name | Sends a new message containing only that property. |
| `reset` | `true` | Deletes the stored message and sets the counter to `0`. |
| `setCounter` | Number | Sets the counter. Negative or invalid values set it to `0`. |

The examples below are for a **function** node wired to the input of the **resend last** node.

### Resend the whole message

```js
msg._ResendLastMsg = { resend: true };
return msg;
```

### Resend a single property

Resend only `msg.payload`:

```js
msg._ResendLastMsg = { resend: "payload" };
return msg;
```

Any other property works the same way, for example `msg.otherMsg`:

```js
msg._ResendLastMsg = { resend: "otherMsg" };
return msg;
```

### Delete the stored message

```js
msg._ResendLastMsg = { reset: true };
return msg;
```

### Set the counter

```js
msg._ResendLastMsg = { setCounter: 10 };
return msg;
```

`setCounter` can be combined with `resend`:

```js
msg._ResendLastMsg = { resend: true, setCounter: 20 };
return msg;
```

### Errors

The node reports an error, which a **catch** node can handle, when:

- there is nothing to resend;
- the requested property does not exist in the stored message;
- `msg._ResendLastMsg` is an empty object.

When a message is handled without errors, a **complete** node can react to it.

## Example flow

An example covering all the control messages is included with the node. In the Node-RED editor, open the menu, select **Import > Examples** and choose **node-red-contrib-resend-last-msg**.

You can also import the file directly: [examples/ResendLastMsg.json](examples/ResendLastMsg.json).

## Changelog

### 2.0.0

- **Breaking change:** `msg.req` and `msg.res` are no longer stored or resent by default, also for existing nodes. To restore the previous behavior, turn off the new **Don't store msg.req and msg.res** option. See [Upgrading to 2.0.0](#upgrading-to-200).
- Fixed the node not starting, and the flow stopping at it, when the counter reset was enabled with no day selected or an invalid time. The reset is now ignored with a warning.

### 1.3.0

- **Required for Node-RED 5.0.11 or later, and for 4.1.19 or later in the 4.x series.** These versions changed how the admin API reads requests, so the button sent an empty message instead of the stored one.
- Fixed the button refusing to resend a stored message when the counter was `0`.
- Fixed single-property resend, which sent the stored object itself, so later nodes could change the stored message.
- Added support for the **complete** node.
- An empty `msg._ResendLastMsg` object can now be handled by a **catch** node.
- Fixed the error texts shown in the editor when the button fails.
- Fixed a hidden error when the node was closed.

### 1.2.0

- The button uses its own admin endpoint.
- Added an example flow.

### 1.1.0

- Added control through `msg._ResendLastMsg` (`resend`, `reset`, `setCounter`).

## License

Licensed under the [Apache License 2.0](LICENSE.md).
