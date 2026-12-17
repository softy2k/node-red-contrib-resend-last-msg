# node-red-contrib-resend-last-msg

A lightweight [Node-RED](https://nodered.org/) node that stores the last message it received and sends it again when you press its button or when it receives a control message.

It is useful for testing and debugging a flow without waiting for the original source to send new data.

## Requirements

- Node-RED 2.0.0 or later
- Node.js 12 or later

> **Note:** Node-RED **5.0.11 or later**, and **4.1.19 or later** in the 4.x series, need version **1.3.0** or later of this node. With version 1.2.0, the button sends an empty message and overwrites the stored one.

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
| **Show Input Counter** | On | Shows the number of received messages in the node status. |
| **Reset counter at a specific time** | Off | Resets the counter to `0` at the chosen time, on the chosen days of the week. Available only when the counter is shown. |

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
