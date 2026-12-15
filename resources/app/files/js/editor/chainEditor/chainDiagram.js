Object.assign(chainHTML, {
  renderChainDiagram: function (chain) {
    let container = DOM.chainDiagram;
    if (!container) return;

    let scripts = chain && chain.scripts ? chain.scripts : [];
    if (scripts.length === 0) {
      container.innerHTML = "";
      container.className = "chain-diagram-placeholder chain-diagram-empty";
      container.textContent = "No scripts - add a script to see the diagram.";
      return;
    }
    container.className = "chain-diagram-placeholder";
    container.innerHTML = "";

    const NS = "http://www.w3.org/2000/svg";
    const NODE_W = 124,
      NODE_H = 40;
    const COL_SPAN = 180,
      ROW_H = 70;
    const PAD_X = 20,
      PAD_TOP = 65,
      PAD_BOTTOM = 20;
    const START_R = 10,
      END_R_OUT = 22,
      END_R_IN = 16;
    const TAB_LABELS = {
      first: "First",
      fap: "Fap",
      stop: "Stop",
      step: "Step",
      cum: "Cum",
      deny: "Deny",
      sequence: "Seq",
    };

    function getTabs(s) {
      if (s.type === "advanced_random") return ["first", "fap", "stop", "cum", "deny"];
      if (s.type === "advanced_single") return ["step", "cum", "deny"];
      if (s.type === "advanced_edge") return [];
      return ["sequence", "cum", "deny"];
    }

    function getEdgeTabs(s) {
      return ["breaks", "cum", "deny"];
    }

    // Separate edge scripts from regular scripts for layout
    let edgeScriptNode =
      scripts.find(function (s) {
        return s.type === "advanced_edge";
      }) || null;
    let regularScripts = scripts.filter(function (s) {
      return s.type !== "advanced_edge";
    });

    // Build reference map to identify soft-only referenced scripts
    let refMap = {};
    regularScripts.forEach(function (s) {
      getTabs(s).forEach(function (tab) {
        (s[tab] || []).forEach(function (msg) {
          (msg.transitions || []).forEach(function (t) {
            if (!t.target.startsWith("script:")) return;
            let tName = t.target.slice(7);
            if (!refMap[tName]) refMap[tName] = { hard: new Set(), soft: new Set() };
            if (t.soft) refMap[tName].soft.add(s.name);
            else refMap[tName].hard.add(s.name);
          });
        });
      });
    });
    let softOnlyReferenced = new Set();
    regularScripts.forEach(function (s) {
      let refs = refMap[s.name];
      if (refs && refs.hard.size === 0 && refs.soft.size > 0) softOnlyReferenced.add(s.name);
    });

    // Collect edges for regular scripts
    let edgeMap = {};
    function addEdge(src, target, tab, pct, soft) {
      let key = src + "|" + target;
      if (!edgeMap[key]) edgeMap[key] = { src: src, target: target, labels: new Set(), maxPct: 0, hasSoft: false };
      edgeMap[key].labels.add(TAB_LABELS[tab] || tab);
      if (pct > edgeMap[key].maxPct) edgeMap[key].maxPct = pct;
      if (soft) edgeMap[key].hasSoft = true;
    }
    regularScripts.forEach(function (s) {
      getTabs(s).forEach(function (tab) {
        (s[tab] || []).forEach(function (msg) {
          let trans = msg.transitions || [];
          let hasRealTrans = trans.some(function (t) {
            return t.target !== "none";
          });
          let totalW = trans.reduce(function (a, t) {
            return a + t.weight;
          }, 0);
          // Implicit end: terminal tabs with no real transitions
          if (!hasRealTrans && (tab === "cum" || tab === "deny")) {
            let endTarget = tab === "cum" ? "end:cum" : "end:deny";
            if (softOnlyReferenced.has(s.name)) {
              refMap[s.name].soft.forEach(function (refName) {
                addEdge(s.name, "script:" + refName, tab, 0, true);
              });
            } else {
              addEdge(s.name, endTarget, tab, 0, false);
            }
            return;
          }
          trans.forEach(function (t) {
            if (t.target === "none") return;
            let pct = totalW > 0 ? (t.weight / totalW) * 100 : 0;
            if (t.target === "end") {
              let endTarget = tab === "cum" ? "end:cum" : "end:deny";
              if (softOnlyReferenced.has(s.name)) {
                refMap[s.name].soft.forEach(function (refName) {
                  addEdge(s.name, "script:" + refName, tab, pct, true);
                });
              } else {
                addEdge(s.name, endTarget, tab, pct, false);
              }
            } else {
              addEdge(s.name, t.target, tab, pct, !!t.soft);
            }
          });
        });
      });
    });
    let edges = Object.values(edgeMap);

    // Collect edges from edge script entries
    let edgeScriptEdges = [];
    if (edgeScriptNode) {
      getEdgeTabs(edgeScriptNode).forEach(function (tab) {
        (edgeScriptNode[tab] || []).forEach(function (entry) {
          let trans = entry.transitions || [];
          let hasRealTrans = trans.some(function (t) {
            return t.target !== "none";
          });
          if (!hasRealTrans && (tab === "cum" || tab === "deny")) {
            edgeScriptEdges.push({ target: "end", label: tab });
            return;
          }
          trans.forEach(function (t) {
            if (t.target.startsWith("script:")) {
              edgeScriptEdges.push({ target: t.target.slice(7), label: tab });
            } else if (t.target === "end") {
              edgeScriptEdges.push({ target: "end", label: tab });
            }
          });
        });
      });
    }

    // BFS layout: assign columns (1-indexed) to regular scripts only
    let scriptMap = {};
    regularScripts.forEach(function (s) {
      scriptMap[s.name] = s;
    });
    let startScript =
      regularScripts.find(function (s) {
        return s.startScript;
      }) ||
      regularScripts[0] ||
      null;

    let colMap = {},
      colRows = {},
      rowMap = {};
    if (startScript) {
      let visited = new Set([startScript.name]);
      let queue = [startScript.name];
      colMap[startScript.name] = 1;
      while (queue.length > 0) {
        let cur = queue.shift();
        let curCol = colMap[cur];
        let curScript = scriptMap[cur];
        if (!curScript) continue;
        getTabs(curScript).forEach(function (tab) {
          (curScript[tab] || []).forEach(function (msg) {
            (msg.transitions || []).forEach(function (t) {
              if (!t.target.startsWith("script:")) return;
              let tName = t.target.slice(7);
              if (!visited.has(tName) && scriptMap[tName]) {
                visited.add(tName);
                colMap[tName] = curCol + 1;
                queue.push(tName);
              }
            });
          });
        });
      }
    }

    // Place unreachable regular scripts after BFS columns
    let maxBFSCol = 1;
    Object.values(colMap).forEach(function (c) {
      if (c > maxBFSCol) maxBFSCol = c;
    });
    let unreachableCol = maxBFSCol + 1;
    regularScripts.forEach(function (s) {
      if (!colMap[s.name]) colMap[s.name] = unreachableCol++;
    });
    let maxScriptCol = unreachableCol - 1;

    // Assign rows within each column (in script array order)
    regularScripts.forEach(function (s) {
      let col = colMap[s.name];
      colRows[col] = colRows[col] || 0;
      rowMap[s.name] = colRows[col]++;
    });

    // Compute pixel positions for regular scripts
    function colX(col) {
      return PAD_X + START_R + COL_SPAN * col;
    }
    function rowY(row) {
      return PAD_TOP + ROW_H * row + ROW_H / 2;
    }

    let nodePos = {};
    regularScripts.forEach(function (s) {
      nodePos[s.name] = { cx: colX(colMap[s.name]), cy: rowY(rowMap[s.name]) };
    });

    let startScriptPos = startScript ? nodePos[startScript.name] : { cx: colX(1), cy: rowY(0) };
    let startNodePos = { cx: PAD_X + START_R, cy: startScriptPos.cy };

    let endCol = maxScriptCol + 1;
    let allCY = Object.values(nodePos).map(function (p) {
      return p.cy;
    });
    let meanCY =
      allCY.length > 0
        ? allCY.reduce(function (a, b) {
            return a + b;
          }, 0) / allCY.length
        : rowY(0);
    let cumEndPos = { cx: colX(endCol), cy: meanCY - ROW_H };
    let denyEndPos = { cx: colX(endCol), cy: meanCY + ROW_H };

    let maxRowCount = Math.max.apply(null, Object.values(colRows).concat([1]));
    let edgeNodePos = edgeScriptNode
      ? { cx: colX(Math.ceil((maxScriptCol + 1) / 2)), cy: PAD_TOP + maxRowCount * ROW_H + ROW_H / 2 }
      : null;
    if (edgeScriptNode) nodePos[edgeScriptNode.name] = edgeNodePos;

    let svgW = Math.max(300, colX(endCol) + END_R_OUT + PAD_X);
    let svgH = Math.max(
      120,
      Math.max(
        PAD_TOP + (edgeScriptNode ? maxRowCount + 1 : maxRowCount) * ROW_H + PAD_BOTTOM,
        denyEndPos.cy + END_R_OUT + PAD_BOTTOM,
      ),
    );

    // Warning: regular scripts with no "end" connection (edge chains exempt, soft-only exempt)
    let isEdgeChain = chain && chain.mode === "edge";
    let hasEnd = new Set();
    if (isEdgeChain) {
      regularScripts.forEach(function (s) {
        hasEnd.add(s.name);
      });
    } else {
      regularScripts.forEach(function (s) {
        if (softOnlyReferenced.has(s.name)) return;
        if (edgeMap[s.name + "|end:cum"] || edgeMap[s.name + "|end:deny"]) hasEnd.add(s.name);
      });
    }
    if (edgeScriptNode) {
      let found = false;
      getEdgeTabs(edgeScriptNode).forEach(function (tab) {
        (edgeScriptNode[tab] || []).forEach(function (entry) {
          let trans = entry.transitions || [];
          let hasRealTrans = trans.some(function (t) {
            return t.target !== "none";
          });
          if (!hasRealTrans && (tab === "cum" || tab === "deny")) {
            found = true;
            return;
          }
          trans.forEach(function (t) {
            if (t.target === "end") found = true;
          });
        });
      });
      if (found) hasEnd.add(edgeScriptNode.name);
    }

    // Create SVG (fills container; content lives in transform group)
    let svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.style.display = "block";
    svg.style.cursor = "grab";

    function svgEl(tag, attrs) {
      let el = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, attrs[k]);
      });
      return el;
    }

    // Defs: arrowhead markers (normal + soft)
    let defs = document.createElementNS(NS, "defs");
    let marker = svgEl("marker", {
      id: "cd-arrow",
      markerWidth: "10",
      markerHeight: "7",
      refX: "9",
      refY: "3.5",
      orient: "auto",
      markerUnits: "userSpaceOnUse",
    });
    let arrowPoly = svgEl("polygon", { points: "0 0,10 3.5,0 7", fill: "#665577" });
    marker.appendChild(arrowPoly);
    defs.appendChild(marker);
    let markerSoft = svgEl("marker", {
      id: "cd-arrow-soft",
      markerWidth: "10",
      markerHeight: "7",
      refX: "9",
      refY: "3.5",
      orient: "auto",
      markerUnits: "userSpaceOnUse",
    });
    let arrowPolySoft = svgEl("polygon", { points: "0 0,10 3.5,0 7", fill: "#997733" });
    markerSoft.appendChild(arrowPolySoft);
    defs.appendChild(markerSoft);
    svg.appendChild(defs);

    // All drawing goes into this group so pan/zoom transforms work
    let g = document.createElementNS(NS, "g");
    svg.appendChild(g);

    // Helper: draw an edge path with optional label
    function drawEdge(x1, y1, x2, y2, label, curved, selfLoop, soft) {
      let stroke = soft ? "#997733" : "#445566";
      let arrowId = soft ? "url(#cd-arrow-soft)" : "url(#cd-arrow)";
      let dash = soft ? "5 3" : "none";
      let lx, ly;
      if (selfLoop) {
        let nx = x1,
          ny = y1;
        g.appendChild(
          svgEl("path", {
            d:
              "M " +
              (nx + 46) +
              " " +
              (ny - 20) +
              " C " +
              (nx + 75) +
              " " +
              (ny - 52) +
              ", " +
              (nx - 75) +
              " " +
              (ny - 52) +
              ", " +
              (nx - 44) +
              " " +
              (ny - 20),
            fill: "none",
            stroke: stroke,
            "stroke-width": "1.5",
            "stroke-dasharray": dash,
            "marker-end": arrowId,
          }),
        );
        lx = nx;
        ly = ny - 58;
      } else if (curved) {
        let ca = Math.max(55, Math.abs(y2 - y1) * 0.5 + Math.abs(x2 - x1) * 0.3 + 30);
        g.appendChild(
          svgEl("path", {
            d: "M " + x1 + " " + y1 + " C " + x1 + " " + (y1 - ca) + ", " + x2 + " " + (y2 - ca) + ", " + x2 + " " + y2,
            fill: "none",
            stroke: stroke,
            "stroke-width": "1.5",
            "stroke-dasharray": dash,
            "marker-end": arrowId,
          }),
        );
        lx = (x1 + x2) / 2;
        ly = Math.min(y1, y2) - ca * 0.5;
      } else {
        g.appendChild(
          svgEl("line", {
            x1: x1,
            y1: y1,
            x2: x2,
            y2: y2,
            stroke: stroke,
            "stroke-width": "1.5",
            "stroke-dasharray": dash,
            "marker-end": arrowId,
          }),
        );
        lx = (x1 + x2) / 2;
        ly = (y1 + y2) / 2 - 8;
      }
      if (label) {
        let approxW = label.length * 6 + 6;
        g.appendChild(
          svgEl("rect", {
            x: lx - approxW / 2,
            y: ly - 10,
            width: approxW,
            height: 13,
            fill: "#0e0e1a",
            rx: "2",
          }),
        );
        let lblEl = svgEl("text", {
          x: lx,
          y: ly,
          "text-anchor": "middle",
          fill: soft ? "#997733" : "#886699",
          "font-size": "10",
          "font-family": "sans-serif",
        });
        lblEl.textContent = label;
        g.appendChild(lblEl);
      }
    }

    // Draw [Start] -> startScript
    if (startScript) {
      drawEdge(
        startNodePos.cx + START_R,
        startNodePos.cy,
        startScriptPos.cx - NODE_W / 2,
        startScriptPos.cy,
        "",
        false,
        false,
      );
    }

    // Draw transition edges
    edges.forEach(function (e) {
      let srcPos = nodePos[e.src];
      if (!srcPos) return;
      let label = Array.from(e.labels).join(", ");
      if (e.maxPct > 0) label += " " + Math.round(e.maxPct) + "%";
      let soft = !!e.hasSoft;

      if (e.target === "script:" + e.src) {
        drawEdge(srcPos.cx, srcPos.cy, 0, 0, label, false, true, soft);
        return;
      }
      if (e.target === "end:cum") {
        drawEdge(srcPos.cx + NODE_W / 2, srcPos.cy, cumEndPos.cx - END_R_OUT, cumEndPos.cy, label, false, false, soft);
        return;
      }
      if (e.target === "end:deny") {
        drawEdge(
          srcPos.cx + NODE_W / 2,
          srcPos.cy,
          denyEndPos.cx - END_R_OUT,
          denyEndPos.cy,
          label,
          false,
          false,
          soft,
        );
        return;
      }
      if (!e.target.startsWith("script:")) return;
      let tName = e.target.slice(7);
      let tgtPos = nodePos[tName];
      if (!tgtPos) return;
      if (colMap[tName] > colMap[e.src]) {
        drawEdge(srcPos.cx + NODE_W / 2, srcPos.cy, tgtPos.cx - NODE_W / 2, tgtPos.cy, label, false, false, soft);
      } else {
        drawEdge(srcPos.cx, srcPos.cy - NODE_H / 2, tgtPos.cx, tgtPos.cy - NODE_H / 2, label, true, false, soft);
      }
    });

    // Draw edges from edge script to its transition targets
    if (edgeScriptNode && edgeNodePos) {
      let seenEdgeTargets = new Set();
      edgeScriptEdges.forEach(function (e) {
        let key = e.label + "|" + e.target;
        if (seenEdgeTargets.has(key)) return;
        seenEdgeTargets.add(key);
        if (e.target === "end") {
          let endPos = e.label === "cum" ? cumEndPos : denyEndPos;
          drawEdge(
            edgeNodePos.cx + NODE_W / 2,
            edgeNodePos.cy,
            endPos.cx - END_R_OUT,
            endPos.cy,
            e.label,
            true,
            false,
            false,
          );
        } else {
          let tgtPos = nodePos[e.target];
          if (tgtPos) {
            drawEdge(
              edgeNodePos.cx,
              edgeNodePos.cy - NODE_H / 2,
              tgtPos.cx,
              tgtPos.cy + NODE_H / 2,
              e.label,
              true,
              false,
              false,
            );
          }
        }
      });
      // Draw spacebar trigger arcs (dashed) from each regular script to edge node
      regularScripts.forEach(function (s) {
        let srcPos = nodePos[s.name];
        if (!srcPos) return;
        drawEdge(srcPos.cx, srcPos.cy + NODE_H / 2, edgeNodePos.cx - NODE_W / 2, edgeNodePos.cy, "", true, false, true);
      });
    }

    // Draw regular script nodes (on top of edges)
    regularScripts.forEach(function (s) {
      let pos = nodePos[s.name];
      let isWarn = !hasEnd.has(s.name) && !softOnlyReferenced.has(s.name);
      let isRandom = s.type === "advanced_random";
      let isSingleNode = s.type === "advanced_single";
      g.appendChild(
        svgEl("rect", {
          x: pos.cx - NODE_W / 2,
          y: pos.cy - NODE_H / 2,
          width: NODE_W,
          height: NODE_H,
          rx: "6",
          fill: "#131320",
          stroke: isWarn ? "#cc4444" : "#3a3a5a",
          "stroke-width": isWarn ? "1.5" : "1",
          "stroke-dasharray": isWarn ? "4 3" : "none",
        }),
      );
      let maxChars = 15;
      let nameStr = s.name.length > maxChars ? s.name.slice(0, maxChars) + "..." : s.name;
      let nameEl = svgEl("text", {
        x: pos.cx - 6,
        y: pos.cy + 1,
        "text-anchor": "middle",
        fill: "#cccccc",
        "font-size": "12",
        "font-family": "sans-serif",
        "dominant-baseline": "middle",
      });
      nameEl.textContent = nameStr;
      g.appendChild(nameEl);
      let badgeEl = svgEl("text", {
        x: pos.cx + NODE_W / 2 - 8,
        y: pos.cy - NODE_H / 2 + 10,
        "text-anchor": "middle",
        fill: isRandom ? "#5588bb" : isSingleNode ? "#bb7755" : "#55aa77",
        "font-size": "9",
        "font-family": "sans-serif",
        "dominant-baseline": "middle",
      });
      badgeEl.textContent = isRandom ? "R" : isSingleNode ? "1" : "S";
      g.appendChild(badgeEl);
    });

    // Draw edge script node (diamond)
    if (edgeScriptNode && edgeNodePos) {
      const EW = NODE_W,
        EH = NODE_H;
      let ex = edgeNodePos.cx,
        ey = edgeNodePos.cy;
      let isWarnEdge = !hasEnd.has(edgeScriptNode.name);
      g.appendChild(
        svgEl("polygon", {
          points:
            ex +
            "," +
            (ey - EH / 2) +
            " " +
            (ex + EW / 2) +
            "," +
            ey +
            " " +
            ex +
            "," +
            (ey + EH / 2) +
            " " +
            (ex - EW / 2) +
            "," +
            ey,
          fill: "#1a1220",
          stroke: isWarnEdge ? "#cc4444" : "#8855aa",
          "stroke-width": isWarnEdge ? "1.5" : "1.5",
          "stroke-dasharray": isWarnEdge ? "4 3" : "none",
        }),
      );
      let maxChars = 12;
      let eName =
        edgeScriptNode.name.length > maxChars ? edgeScriptNode.name.slice(0, maxChars) + "..." : edgeScriptNode.name;
      let eNameEl = svgEl("text", {
        x: ex,
        y: ey - 4,
        "text-anchor": "middle",
        fill: "#cc99ff",
        "font-size": "11",
        "font-family": "sans-serif",
        "dominant-baseline": "middle",
      });
      eNameEl.textContent = eName;
      g.appendChild(eNameEl);
      let eSpaceEl = svgEl("text", {
        x: ex,
        y: ey + 8,
        "text-anchor": "middle",
        fill: "#997733",
        "font-size": "9",
        "font-family": "sans-serif",
        "dominant-baseline": "middle",
      });
      eSpaceEl.textContent = "SPACE";
      g.appendChild(eSpaceEl);
    }

    // Draw [Start] node
    g.appendChild(
      svgEl("circle", {
        cx: startNodePos.cx,
        cy: startNodePos.cy,
        r: START_R,
        fill: "#667788",
      }),
    );

    // Draw [Cum] end node
    g.appendChild(
      svgEl("circle", {
        cx: cumEndPos.cx,
        cy: cumEndPos.cy,
        r: END_R_OUT,
        fill: "#131320",
        stroke: "#557755",
        "stroke-width": "1.5",
      }),
    );
    g.appendChild(
      svgEl("circle", {
        cx: cumEndPos.cx,
        cy: cumEndPos.cy,
        r: END_R_IN,
        fill: "none",
        stroke: "#557755",
        "stroke-width": "1",
      }),
    );
    let cumTextEl = svgEl("text", {
      x: cumEndPos.cx,
      y: cumEndPos.cy + 1,
      "text-anchor": "middle",
      fill: "#77aa77",
      "font-size": "10",
      "font-family": "sans-serif",
      "dominant-baseline": "middle",
    });
    cumTextEl.textContent = "Cum";
    g.appendChild(cumTextEl);

    // Draw [Deny] end node
    g.appendChild(
      svgEl("circle", {
        cx: denyEndPos.cx,
        cy: denyEndPos.cy,
        r: END_R_OUT,
        fill: "#131320",
        stroke: "#774455",
        "stroke-width": "1.5",
      }),
    );
    g.appendChild(
      svgEl("circle", {
        cx: denyEndPos.cx,
        cy: denyEndPos.cy,
        r: END_R_IN,
        fill: "none",
        stroke: "#774455",
        "stroke-width": "1",
      }),
    );
    let denyTextEl = svgEl("text", {
      x: denyEndPos.cx,
      y: denyEndPos.cy + 1,
      "text-anchor": "middle",
      fill: "#aa7777",
      "font-size": "10",
      "font-family": "sans-serif",
      "dominant-baseline": "middle",
    });
    denyTextEl.textContent = "Deny";
    g.appendChild(denyTextEl);

    container.appendChild(svg);

    // Pan/zoom: restore state and wire up interactions
    let panX = chainHTML._diagramPanX;
    let panY = chainHTML._diagramPanY;
    let zoom = chainHTML._diagramScale;

    function applyTransform() {
      g.setAttribute("transform", "translate(" + panX + "," + panY + ") scale(" + zoom + ")");
      chainHTML._diagramPanX = panX;
      chainHTML._diagramPanY = panY;
      chainHTML._diagramScale = zoom;
    }
    applyTransform();

    let isPanning = false,
      panStartX,
      panStartY,
      panOriginX,
      panOriginY;

    svg.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      isPanning = true;
      panStartX = e.clientX;
      panStartY = e.clientY;
      panOriginX = panX;
      panOriginY = panY;
      svg.style.cursor = "grabbing";
      e.preventDefault();

      function onMove(ev) {
        panX = panOriginX + (ev.clientX - panStartX);
        panY = panOriginY + (ev.clientY - panStartY);
        applyTransform();
      }
      function onUp() {
        isPanning = false;
        svg.style.cursor = "grab";
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
      }
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    });

    svg.addEventListener(
      "wheel",
      function (e) {
        e.preventDefault();
        e.stopPropagation();
        let rect = svg.getBoundingClientRect();
        let mx = e.clientX - rect.left;
        let my = e.clientY - rect.top;
        let factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
        let newZoom = Math.max(0.1, Math.min(5.0, zoom * factor));
        panX = mx - (mx - panX) * (newZoom / zoom);
        panY = my - (my - panY) * (newZoom / zoom);
        zoom = newZoom;
        applyTransform();
      },
      { passive: false },
    );
  },
});
