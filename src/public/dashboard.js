console.log('dashboard loaded')

const token =
    localStorage.getItem(
        'token'
    )

async function loadTransactions() {

    try {

        const res =

            await fetch(

                '/api/transactions',

                {

                    headers: {

                        Authorization:
                            `Bearer ${token}`

                    }

                }

            )

        const data =
            await res.json()

        let rows = ''

        data.forEach(t => {

            rows += `

<tr>

<td>

${t.date?.slice(0, 10)}

</td>

<td>

${t.description || '-'}

</td>

<td>

${t.type}

</td>

<td>

₹${t.amount}

</td>

<td>

<button
onclick="editTx('${t.id}')">

Edit

</button>

<button
onclick="deleteTx('${t.id}')">

Delete

</button>

</td>

</tr>

`
        })

        document.getElementById(
            'tx'
        ).innerHTML =
            rows

    }

    catch (err) {

        console.log(err)

    }

}

window.addTx =

    async function () {

        console.log(
            'BUTTON CLICKED'
        )

        const body = {

            amount:
                Number(
                    amount.value
                ),

            description:
                description.value,

            categoryId:

                type.value ===

                    'EXPENSE'

                    ?

                    document
                        .getElementById(
                            'txCategory'
                        )
                        .value

                    :

                    null,

            type:
                type.value,

            currency:
                'INR',

            date:
                new Date()

        }
        console.log(body)

        await fetch(

            '/api/transactions',

            {

                method: 'POST',

                headers: {

                    Authorization:
                        `Bearer ${token}`,

                    'Content-Type':
                        'application/json'

                },

                body:
                    JSON.stringify(
                        body
                    )

            }

        )

        await loadTransactions()
        loadSummary()

    }

window.deleteTx =

    async function (id) {

        await fetch(

            '/api/transactions/' + id,

            {

                method: 'DELETE',

                headers: {

                    Authorization:
                        `Bearer ${token}`

                }

            }

        )

        loadTransactions()
        loadSummary()

    }

window.editTx =

    async function (id) {

        const amount =

            prompt(
                'New amount'
            )

        const description =

            prompt(
                'New description'
            )

        await fetch(

            '/api/transactions/' + id,

            {

                method: 'PATCH',

                headers: {

                    Authorization:
                        `Bearer ${token}`,

                    'Content-Type':
                        'application/json'

                },

                body:
                    JSON.stringify({

                        amount:
                            Number(
                                amount
                            ),

                        description

                    })

            }

        )

        loadTransactions()
        loadSummary()

    }

window.saveBudget =

    async function () {

        const body = {

            categoryId:

                document
                    .getElementById(
                        'budgetCategory'
                    )
                    .value,

            limit:

                Number(
                    budgetLimit.value
                ),

            month:

                new Date()
                    .getMonth() + 1,

            year:

                new Date()
                    .getFullYear()

        }

        console.log(body)

        const res =

            await fetch(

                '/api/budgets',

                {

                    method: 'POST',

                    headers: {

                        Authorization:
                            `Bearer ${token}`,

                        'Content-Type':
                            'application/json'

                    },

                    body:
                        JSON.stringify(
                            body
                        )

                }

            )

        const data =

            await res.json()

        console.log(data)

        await loadBudget()

        alert(
            'Budget Saved'
        )

    }


async function loadSummary() {

    const res =

        await fetch(

            '/api/dashboard/summary',

            {

                headers: {

                    Authorization:
                        `Bearer ${token}`

                }

            }

        )

    const data =

        await res.json()

    income.innerText =
        '₹' +
        data.income

    expense.innerText =
        '₹' +
        data.expense

    savings.innerText =
        '₹' +
        data.savings

}

async function loadBudget() {

    const res =

        await fetch(

            '/api/budget-progress',

            {

                headers: {

                    Authorization:
                        `Bearer ${token}`

                }

            }

        )

    const data =

        await res.json()

    let html = ''

    data.forEach(b => {

        html += `

<tr>

<td>

${b.category?.name || 'General'}

</td>

<td>

₹${b.limit}

</td>

</tr>

`

    })

    budgetRows.innerHTML =
        html

}

function toggleCategory() {

    const t =

        document
            .getElementById(
                'type'
            )
            .value

    document
        .getElementById(
            'categoryBox'
        )
        .style.display =

        t === 'EXPENSE'

            ?

            'block'

            :

            'none'

}

document
    .getElementById(
        'type'
    )
    .addEventListener(

        'change',

        toggleCategory

    )

toggleCategory()
window.logout =

    function () {

        localStorage.removeItem(
            'token'
        )

        window.location = '/'

    }
loadSummary()
loadTransactions()
loadBudget()
