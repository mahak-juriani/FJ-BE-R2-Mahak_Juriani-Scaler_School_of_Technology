const axios =
    require('axios')

exports.convert =
    async (

        amount,

        from,

        to

    ) => {

        if (
            from === to
        ) {

            return Number(
                amount
            )

        }

        try {

            const res =

                await axios.get(

                    `https://open.er-api.com/v6/latest/${from}`

                )

            const rate =

                res
                    .data
                    .rates[to]

            return (

                Number(
                    amount
                )

                *

                rate

            )

        }

        catch {

            return Number(
                amount
            )

        }

    }