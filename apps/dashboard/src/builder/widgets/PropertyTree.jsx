function TreeNode({ node }) {
  return (
    <li className="tree-node">
      <span className="tree-node-label">{node.label}</span>
      {node.children?.length ? (
        <ul className="tree-children">
          {node.children.map((child, i) => (
            <TreeNode key={i} node={child} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export default function PropertyTree({ label, data }) {
  const nodes = data.nodes ?? [];

  return (
    <div className="widget-tree">
      <div className="label">{label}</div>
      <ul className="tree-root">
        {nodes.map((node, i) => (
          <TreeNode key={i} node={node} />
        ))}
      </ul>
    </div>
  );
}
