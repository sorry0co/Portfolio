
/* PAGE NAVIGATION */

function showPage(pageName, clickedLink) {

    let pages = document.querySelectorAll(".page");

    pages.forEach(function(page) {
        page.classList.remove("active-page");
    });

    document.getElementById(pageName).classList.add("active-page");

    let links = document.querySelectorAll(".sidebar nav a");

    links.forEach(function(link) {
        link.classList.remove("active");
    });

    clickedLink.classList.add("active");
}


/* CHART DATA */

function changePeriod() {

    let period = document.getElementById("period").value;

    let chart = document.getElementById("chart");
    let days = document.getElementById("days");

    let values = [];
    let labels = [];

    if (period === "week") {

        values = [40, 65, 50, 85, 60, 95, 75];
        labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    } else if (period === "month") {

        values = [50, 70, 45, 85, 65, 90, 75];
        labels = ["1-4", "5-8", "9-12", "13-16", "17-20", "21-24", "25-30"];

    } else {

        values = [45, 60, 75, 55, 90, 80, 100];
        labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"];

    }

    chart.innerHTML = "";

    values.forEach(function(value) {

        let bar = document.createElement("div");

        bar.className = "bar";
        bar.style.height = value + "%";

        chart.appendChild(bar);

    });

    days.innerHTML = "";

    labels.forEach(function(label) {

        let day = document.createElement("span");

        day.textContent = label;

        days.appendChild(day);

    });
}


/* TRANSACTION DATA */

let transactions = [
    ["Bitcoin", "#TX10291", "Sale", "$2,450", "Completed"],
    ["Ethereum", "#TX10292", "Purchase", "$1,200", "Completed"],
    ["Solana", "#TX10293", "Sale", "$850", "Pending"],
    ["BNB", "#TX10294", "Sale", "$1,600", "Completed"]
];

let transactionList = document.getElementById("transaction-list");

transactions.forEach(function(item) {

    let row = document.createElement("tr");

    item.forEach(function(value, index) {

        let cell = document.createElement("td");

        cell.textContent = value;

        if (index === 4) {
            cell.className = value === "Completed" ? "green" : "yellow";
        }

        row.appendChild(cell);

    });

    transactionList.appendChild(row);

});


/* DOWNLOAD REPORT */

function downloadReport() {

    let report = "Asset,Transaction ID,Type,Amount,Status\n";

    transactions.forEach(function(item) {
        report += item.join(",") + "\n";
    });

    let file = new Blob([report], {
        type: "text/csv"
    });

    let link = document.createElement("a");

    link.href = URL.createObjectURL(file);
    link.download = "crypto-sales-report.csv";

    link.click();

    URL.revokeObjectURL(link.href);
}


/* SETTINGS */

function saveSettings() {

    document.getElementById("save-message").textContent =
        "Settings saved successfully!";

}
