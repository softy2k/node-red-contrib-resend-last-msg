module.exports = function (RED) {
  "use strict";
  const { scheduleTask } = require("cronosjs");

  function ResendLastMsgNode(config) {
    RED.nodes.createNode(this, config);

    let node = this;
    node.status({ fill: "", shape: "", text: "" });

    let data = new Map();

    let msgPayloadOnly = config.msgPayloadOnly;
    if (msgPayloadOnly === undefined) msgPayloadOnly = false;

    let skipReqRes = config.skipReqRes;
    if (skipReqRes === undefined) skipReqRes = true;

    let showInputCounter = config.showInputCounter;
    if (showInputCounter === undefined) showInputCounter = true;

    let resetCounter = config.resetCounter;
    if (resetCounter === undefined) resetCounter = false;

    let cronExpression = config.crontab;
    let task = null;

    if (showInputCounter && resetCounter) {
      try {
        task = scheduleTask(cronExpression, () => {
          data.set("countIN", 0);
          node.status({ fill: "yellow", shape: "dot", text: 0 });
        });
      } catch (err) {
        // An invalid schedule must not stop the node from being created
        node.warn(
          "Counter reset ignored: select a valid time and at least one day",
        );
      }
    }

    data.set("redMSG", {});
    data.set("countIN", 0);

    node.on("input", function (msg, send, done) {
      let origine = "";

      if (msg.__user_inject_props__ === "injectxyz_flag") {
        origine = "internal";
        delete msg.__user_inject_props__;
      } else origine = "external";

      let counter = data.get("countIN");

      if ("_ResendLastMsg" in msg) {
        const resendOptions = msg._ResendLastMsg || {};
        const resendKeys = Object.keys(resendOptions).length;

        if (resendKeys > 0) {
          if ("setCounter" in resendOptions) {
            const newCounter = Math.max(
              parseInt(resendOptions.setCounter, 10) || 0,
              0,
            );
            data.set("countIN", newCounter);
            node.status({ fill: "yellow", shape: "dot", text: newCounter });
            if (resendKeys === 1) return done(); // Exit if this was the only option
          }

          const savedMsg = data.get("redMSG");
          const hasSavedMsg = Object.keys(savedMsg || {}).length > 0;

          if (resendOptions.resend) {
            if (!hasSavedMsg) {
              node.status({
                fill: "yellow",
                shape: "dot",
                text: "Nothing to resend",
              });
              return done("Nothing to resend");
            }

            if (resendOptions.resend === true) {
              node.status({ fill: "green", shape: "dot", text: "Resend All" });
              send(RED.util.cloneMessage(savedMsg));
            } else if (resendOptions.resend in savedMsg) {
              node.status({
                fill: "blue",
                shape: "dot",
                text: `Resend ${resendOptions.resend}`,
              });
              send(
                RED.util.cloneMessage({
                  [resendOptions.resend]: savedMsg[resendOptions.resend],
                }),
              );
            } else {
              node.status({
                fill: "yellow",
                shape: "dot",
                text: "Invalid Resend Key",
              });
              return done(
                `Requested key '${resendOptions.resend}' does not exist in saved message`,
              );
            }
            return done();
          }

          if (resendOptions.reset) {
            data.set("redMSG", undefined);
            data.set("countIN", 0);
            node.status({ fill: "red", shape: "dot", text: "Reset Msg" });
            return done();
          }

          node.status({ fill: "yellow", shape: "dot", text: "Nothing to do" });
          return done();
        } else {
          node.status({
            fill: "yellow",
            shape: "dot",
            text: "Empty config msg",
          });
          return done("msg._ResendLastMsg is empty");
        }
      }

      if (origine === "internal" && Object.keys(msg).length === 1) {
        const savedMsg = data.get("redMSG");
        if (Object.keys(savedMsg || {}).length === 0) {
          node.status({ fill: "red", shape: "dot", text: "Nothing to resend" });
          return done("Nothing to resend");
        }

        msg = RED.util.cloneMessage(savedMsg); // Restoring Previous Message
        node.status({ fill: "green", shape: "dot", text: "Resend Last" });
      } else {
        // Storing new message
        let toStore = msg;
        if (msgPayloadOnly) toStore = { payload: msg.payload };
        else if (skipReqRes) {
          const { req, res, ...rest } = msg;
          toStore = rest;
        }
        data.set("redMSG", RED.util.cloneMessage(toStore));

        counter++;
        data.set("countIN", counter);

        if (showInputCounter)
          node.status({ fill: "blue", shape: "dot", text: counter });
        else node.status({ fill: "", shape: "", text: "" });
      }

      send(msg); // Sending Message
      done();
    });

    node.on("close", function () {
      node.status({ fill: "", shape: "", text: "" });

      if (task) task.stop();
    });
  }

  RED.nodes.registerType("resend last", ResendLastMsgNode);

  RED.httpAdmin.post(
    "/injectResendLastMsg/:id",
    RED.auth.needsPermission("injectResendLastMsg.write"),
    function (req, res) {
      const node = RED.nodes.getNode(req.params.id);
      if (!node) return res.sendStatus(404);
      // Do not rely on req.body: recent Node-RED versions no longer parse
      // urlencoded bodies on admin routes
      node.receive({ __user_inject_props__: "injectxyz_flag" });
      res.sendStatus(200);
    },
  );
};
