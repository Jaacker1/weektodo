function setAttribute(tokens, idx, name, value) {
  const attributeIndex = tokens[idx].attrIndex(name);
  if (attributeIndex < 0) {
    tokens[idx].attrPush([name, value]);
  } else {
    tokens[idx].attrs[attributeIndex][1] = value;
  }
}

export default {
  renderBlankLinks(md) {
    var defaultRender =
      md.renderer.rules.link_open ||
      function (tokens, idx, options, env, self) {
        return self.renderToken(tokens, idx, options);
      };

    md.renderer.rules.link_open = function (tokens, idx, options, env, self) {
      setAttribute(tokens, idx, "target", "_blank");
      setAttribute(tokens, idx, "rel", "noopener noreferrer");
      return defaultRender(tokens, idx, options, env, self);
    };
  },
};
