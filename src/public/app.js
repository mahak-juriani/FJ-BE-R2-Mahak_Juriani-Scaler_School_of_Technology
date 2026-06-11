let chart

async function loadDashboard(){

const token=
prompt("Enter JWT")

const res=
await fetch(
'/api/dashboard/summary',
{
headers:{
Authorization:`Bearer ${token}`
}
}
)

const data=
await res.json()

income.innerText=data.income
expense.innerText=data.expense
savings.innerText=data.savings

if(chart){
chart.destroy()
}

chart=
new Chart(

document.getElementById(
'chart'
),

{

type:'bar',

data:{

labels:[
'Income',
'Expense',
'Savings'
],

datasets:[{

label:
'Finance Summary',

data:[

data.income,

data.expense,

data.savings

]

}]

}

}

)

}