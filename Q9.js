export function q9(data)
{
    const margin = { top: 30, right: 50, bottom: 50, left: 120 }, 
          width = 450, height = 200; 

    // cha để căn giữa toàn bộ khung trắng
    const outer = d3.select("#Q9")
        .html("")
        .append("div")
        .style("display", "flex")
        .style("justify-content", "center")
        .style("width", "100%");
        
    const data9 = data.map(d => ({
        "Mã đơn hàng": d["Mã đơn hàng"],
        "Nhóm hàng": `[${d["Mã nhóm hàng"]}] ${d["Tên nhóm hàng"]}`,
        "Mặt hàng": `[${d["Mã mặt hàng"]}] ${d["Tên mặt hàng"]}`,
        "Thành tiền": parseFloat(d["Thành tiền"]) || 0,
        "SL": parseFloat(d["SL"]) || 0,
        "Tháng tạo đơn": `Tháng ${new Date(d["Thời gian tạo đơn"]).getMonth() + 1}`
    }));

    const tong_nhom = d3.rollup(data9,
        v => new Set(v.map(d => d["Mã đơn hàng"])).size,
        d => d["Nhóm hàng"]
    );

    const df_grouped = d3.rollup(data9,
        v => new Set(v.map(d => d["Mã đơn hàng"])).size,
        d => d["Nhóm hàng"], d => d["Mặt hàng"]
    );

    const df_result = Array.from(df_grouped).flatMap(([group, items]) =>
        Array.from(items).map(([item, count]) => ({
            "Nhóm hàng": group,
            "Mặt hàng": item,
            "don_hang_mat_hang": count,
            "tong_don_theo_nhom": tong_nhom.get(group),
            "Xác suất bán": count / tong_nhom.get(group)
        }))
    );

    df_result.sort((a, b) => b["Xác suất bán"] - a["Xác suất bán"]);
    const groupedData = d3.groups(df_result, d => d["Nhóm hàng"]);

    const orderedGroups = ["[BOT] Bột", "[SET] Set trà", "[THO] Trà hoa", "[TMX] Trà mix", "[TTC] Trà củ, quả sấy"];
    const sortedGroupedData = orderedGroups
        .map(group => groupedData.find(g => g[0] === group))
        .filter(g => g);

        
    // khung trắng chứa chart
    const wrapper = outer.append("div")
        .attr("class", "big-chart-box")
        .style("background", "white")
        .style("border-radius", "12px")
        .style("padding", "20px")
        .style("display", "grid")
        // cho phép auto-fit xuống hàng và căn giữa hàng cuối
        .style("grid-template-columns", "repeat(auto-fit, minmax(450px, 1fr))")
        .style("justify-content", "center")
        .style("gap", "20px")
        .style("max-width", "1500px"); // giới hạn rộng khung
    

    // thang màu + tooltip
    const colorScale = d3.scaleOrdinal(d3.schemeTableau10);

    const tooltip = d3.select("body").append("div")
        .attr("class", "tooltip")
        .style("opacity", 0)
        .style("position", "absolute")
        .style("padding", "10px")
        .style("pointer-events", "none")
        .style("text-align", "left");

    // vẽ từng group
    sortedGroupedData.forEach(([group, data], index) => {
        // thêm trực tiếp svg vào wrapper
        const svg = wrapper.append("svg")
            .attr("width", width + margin.left + margin.right)
            .attr("height", height + margin.top + margin.bottom);

        const groupChart = svg.append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        const x = d3.scaleLinear()
            .domain([0, d3.max(data, d => d["Xác suất bán"]) * 1.1])
            .range([0, width - margin.left - margin.right]);

        const y = d3.scaleBand()
            .domain(data.map(d => d["Mặt hàng"]))
            .range([0, height])
            .padding(0.3);

        const bars = groupChart.selectAll(".bar")
            .data(data)
            .enter()
            .append("rect")
            .attr("class", "bar")
            .attr("x", 0)
            .attr("y", d => y(d["Mặt hàng"]))
            .attr("width", d => x(d["Xác suất bán"]))
            .attr("height", y.bandwidth())
            .attr("fill", d => colorScale(d["Mặt hàng"]))
            .on("mouseover", function (event, d) {
                tooltip.transition()
                    .duration(200)
                    .style("opacity", .9);
                tooltip.html(`
                    <strong>Mặt hàng:</strong> ${d["Mặt hàng"]}<br>
                    <strong>Nhóm hàng:</strong> ${d["Nhóm hàng"]}<br>
                    <strong>SL Đơn Bán:</strong> ${d["don_hang_mat_hang"].toLocaleString()}<br>
                    <strong>Xác suất Bán / Nhóm hàng:</strong> ${(d["Xác suất bán"] * 100).toFixed(0)}%
                `)
                    .style("left", (event.pageX + 5) + "px")
                    .style("top", (event.pageY - 28) + "px")
                    .style("font-size", "11px");
            })
            .on("mouseout", function () {
                tooltip.transition()
                    .duration(500)
                    .style("opacity", 0);
            })
            .on("click", function () {
                const isActive = d3.select(this).attr("opacity") === "0.3";
                if (isActive) {
                    bars.attr("opacity", 1);
                } else {
                    bars.attr("opacity", 0.3);
                    d3.select(this).attr("opacity", 1);
                }
            });

        groupChart.selectAll(".label")
            .data(data)
            .enter()
            .append("text")
            .attr("class", "label")
            .attr("x", d => x(d["Xác suất bán"]) - 5)
            .attr("y", d => y(d["Mặt hàng"]) + y.bandwidth() / 2)
            .attr("dy", ".35em")
            .text(d => `${(d["Xác suất bán"] * 100).toFixed(1)}%`)
            .style("font-size", "10px")
            .style("fill", "white")
            .style("text-anchor", "end");

        groupChart.append("g")
            .attr("transform", `translate(0,${height})`)
            .call(d3.axisBottom(x).tickFormat(d => `${(d * 100).toFixed(0)}%`).ticks(5))
            .style("font-size", "10px");

        groupChart.append("g")
            .call(d3.axisLeft(y))
            .selectAll("text")
            .style("font-size", "10px")
            .style("text-anchor", "end");

        groupChart.append("text")
            .attr("x", (width - margin.left - margin.right) / 2)
            .attr("y", -10)
            .attr("text-anchor", "middle")
            .attr("font-size", "13px")
            .attr("font-weight", "bold")
            .text(group);
    }); // đóng forEach
}
