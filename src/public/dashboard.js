const token =

    localStorage.getItem(
        'token'
    )

if (

    token !== 'google-login'

    &&

    !token

) {

    location = '/'

}

async function load() {

    const res =

        await fetch(

            '/api/dashboard',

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
        data.income

    expense.innerText =
        data.expense

    savings.innerText =
        data.savings

}

function logout() {

    localStorage.removeItem(
        'token'
    )

    location = '/'

}

load()

async function addTx() {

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
                JSON.stringify({

                    amount:
                        amount.value,

                    type:
                        type.value,

                    date:
                        new Date(),

                    currency:
                        'INR'

                })

        }

    )

    load()

}